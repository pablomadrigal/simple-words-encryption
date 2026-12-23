// Uso: node --test tests/*.test.js   (requiere playwright)
const { test, before, after, beforeEach } = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const { chromium } = require('playwright');

let browser, page;
before(async () => { browser = await chromium.launch(); });
after(async () => { await browser.close(); });
beforeEach(async () => {
  await page?.close();
  page = await browser.newPage();
  await page.route(/^https?:/, r => r.abort());
  await page.goto('file://' + path.resolve(__dirname, '../encryptor.html'));
});

const word = i => page.locator('#rows tr').nth(i).locator('input[type="text"]');
const offset = i => page.locator('#rows tr').nth(i).locator('input[type="number"]');
const langBtn = (i, l) => page.locator('#rows tr').nth(i).locator(`button[data-lang="${l}"]`);
const out = () => page.locator('#output').textContent();
const list = l => page.evaluate(l => l === 'es' ? BIP39_ESP : BIP39_ENG, l);
const at = (l, i) => l[(i + 2048) % 2048];

test('lista mixta: salida solo en español o solo en inglés', async () => {
  const es = await list('es'), en = await list('en');
  await word(0).fill('casa'); await offset(0).fill('4');
  await word(1).fill('able'); await offset(1).fill('7');
  const i = es.indexOf('casa') - 4, j = en.indexOf('able') - 7;
  assert.equal(await out(), `${at(es, i)} ${at(es, j)}`);
  await page.check('input[name="outLang"][value="en"]');
  assert.equal(await out(), `${at(en, i)} ${at(en, j)}`);
  assert.equal(await word(0).inputValue(), 'casa');
});

test('encriptar y desencriptar es reversible en las cuatro combinaciones', async () => {
  for (const [src, w] of [['es', 'casa'], ['en', 'able'], ['es', 'abaco'], ['en', 'zoo']]) {
    for (const mid of ['es', 'en']) {
      await page.click('#modeEncrypt');
      await page.check(`input[name="outLang"][value="${mid}"]`);
      await word(0).fill(w); await offset(0).fill('5');
      const enc = await out();
      await page.click('#modeDecrypt');
      await page.check(`input[name="outLang"][value="${src}"]`);
      await word(0).fill(enc);
      if (await langBtn(0, mid).isVisible()) await langBtn(0, mid).click();
      assert.equal(await out(), w);
    }
  }
});

test('una única coincidencia no se rellena sola; Enter, Tab y clic la aceptan', async () => {
  for (const accept of ['Enter', 'Tab', 'click']) {
    await word(0).fill('');
    await word(0).pressSequentially('abando');
    assert.equal(await word(0).inputValue(), 'abando');
    assert.equal(await page.locator('#autocomplete li').count(), 1);
    if (accept === 'click') await page.click('#autocomplete li');
    else await page.keyboard.press(accept);
    assert.equal(await word(0).inputValue(), 'abandon');
    assert.equal(await page.locator('#autocomplete').isVisible(), false);
  }
});

test('Shift+Tab sale sin autocompletar', async () => {
  await word(1).pressSequentially('abando');
  await page.keyboard.press('Shift+Tab');
  assert.equal(await word(1).inputValue(), 'abando');
});

test('palabra completa: Enter y Tab no la cambian por otra', async () => {
  await page.check('input[name="searchMode"][value="contains"]');
  for (const k of ['Enter', 'Tab']) {
    await word(0).fill(''); await word(0).pressSequentially('able');
    await page.keyboard.press(k);
    assert.equal(await word(0).inputValue(), 'able');
  }
});

test('palabra ambigua queda pendiente hasta elegir idioma', async () => {
  const es = await list('es'), en = await list('en');
  await word(0).pressSequentially('video');
  await page.keyboard.press('Enter');
  assert.match(await out(), /\[\?video ES\/EN\]/);
  await langBtn(0, 'en').click();
  assert.equal(await out(), at(es, en.indexOf('video') - 1));
  await langBtn(0, 'es').click();
  assert.equal(await out(), at(es, es.indexOf('video') - 1));
  // volver a pasar por el campo conserva la elección
  await word(0).focus(); await page.keyboard.press('Tab');
  assert.equal(await out(), at(es, es.indexOf('video') - 1));
  // cambiar la palabra la descarta
  await word(0).fill('menu');
  assert.match(await out(), /\[\?menu ES\/EN\]/);
});

test('la sugerencia de una ambigua fija su idioma', async () => {
  const es = await list('es'), en = await list('en');
  await word(0).pressSequentially('vide');
  await page.click('#autocomplete li[data-word="video"][data-lang="en"]');
  assert.equal(await out(), at(es, en.indexOf('video') - 1));
});

test('palabra inválida se conserva y se marca al salir', async () => {
  await word(0).pressSequentially('zzz');
  await offset(0).focus();
  assert.equal(await word(0).inputValue(), 'zzz');
  assert.equal(await word(0).getAttribute('aria-invalid'), 'true');
  await word(0).fill('casa');
  assert.equal(await word(0).getAttribute('aria-invalid'), null);
});

const paste = (i, text) => word(i).evaluate((el, text) => {
  el.focus();
  const clipboardData = new DataTransfer();
  clipboardData.setData('text/plain', text);
  return el.dispatchEvent(new ClipboardEvent('paste', { clipboardData, bubbles: true, cancelable: true }));
}, text);
const words = () => page.locator('#rows input[type="text"]').evaluateAll(els => els.map(e => e.value));
const offsets = () => page.locator('#rows input[type="number"]').evaluateAll(els => els.map(e => e.value));

test('offset 0 no desplaza; offset vacío usa el número de fila', async () => {
  const es = await list('es');
  await word(0).fill('casa'); await offset(0).fill('0');
  await word(1).fill('casa'); await offset(1).fill('');
  assert.equal(await out(), `casa ${at(es, es.indexOf('casa') - 2)}`);
});

test('pegar una lista la reparte en filas', async () => {
  await paste(0, '1. casa\n2. Able, ábaco;\r\n4) video  zzz');
  assert.deepEqual(await words(), ['casa', 'able', 'abaco', 'video', 'zzz']);
  assert.deepEqual(await offsets(), ['1', '2', '3', '4', '5']);
  assert.equal(await word(4).getAttribute('aria-invalid'), 'true');
  assert.match(await out(), /\[\?video ES\/EN\] \[\?zzz\]$/);
});

test('pegar una lista no pisa palabras ya escritas', async () => {
  await word(0).fill('casa'); await word(1).fill('zoo');
  await paste(0, 'able abaco');
  assert.deepEqual(await words(), ['casa', 'able', 'abaco', 'zoo']);
});

test('pegar una sola palabra se deja al navegador', async () => {
  assert.equal(await paste(0, ' casa '), true);
});

test('una palabra con tilde se reconoce', async () => {
  await offset(0).fill('0');
  await word(0).fill('ábaco');
  assert.equal(await out(), 'abaco');
});

test('ni el resultado ni la lista se pueden copiar; una palabra en su campo sí', async () => {
  await page.context().grantPermissions(['clipboard-read', 'clipboard-write']);
  await word(0).fill('casa'); await offset(0).fill('0');
  await page.evaluate(() => navigator.clipboard.writeText('previo'));
  const clip = () => page.evaluate(() => navigator.clipboard.readText());
  await page.locator('h1').click();
  await page.keyboard.press('Control+a'); await page.keyboard.press('Control+c');
  assert.doesNotMatch(await clip(), /casa/);
  await page.locator('#output').click({ clickCount: 3 });
  await page.keyboard.press('Control+c');
  assert.doesNotMatch(await clip(), /casa/);
  // selección forzada por código: la frena el manejador de copy
  await page.evaluate(() => getSelection().selectAllChildren(document.getElementById('output')));
  await page.keyboard.press('Control+c');
  assert.equal(await clip(), 'previo');
  await word(0).focus();
  await page.keyboard.press('Control+a'); await page.keyboard.press('Control+c');
  assert.equal(await clip(), 'casa');
  // pegado real desde el portapapeles
  await page.evaluate(() => navigator.clipboard.writeText('able zoo'));
  await word(1).focus(); await page.keyboard.press('Control+v');
  assert.deepEqual(await words(), ['casa', 'able', 'zoo']);
});
