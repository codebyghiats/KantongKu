import assert from 'node:assert/strict';
import { chromium } from 'playwright-core';
import { preview } from 'vite';
import { parseReceipt } from './src/services/receiptParser.ts';

for (const [text, amount] of [
  ['TOTAL TAGIHAN Rp\n25.000',25000], ['Total yang harus dibayar IDR 30.000',30000],
  ['Sabun 12.000\nGRAND TOTAL 25.000',25000], ['TOTAL Rp 25.000,00',25000],
  ['TOTAL Rp 25,000.00',25000], ['',null], ['SUBTOTAL 50.000\nTUNAI 100.000',null],
  ['TOTAL 55.000\nTOTAL 65.000',null], ['TOTAL\nRp 50.000',50000]
]) assert.equal(parseReceipt(text).amount,amount);
assert.equal(parseReceipt('2026-12-16').date,'2026-12-16');
assert.equal(parseReceipt('31/02/26').date,'');
const {classifyMerchant} = await import('./src/services/merchantClassifier.ts');
const labels = new Set(['food','book']);
const history = [
  {merchant:'Melati Bakery',categoryId:'food',source:'manual'},
  {merchant:'Buku Mentari',categoryId:'book',source:'ocr',userCorrectedAi:true}
];
assert.equal(classifyMerchant('Melati Bakery Bandung',history,labels)?.categoryId,'food');
assert.equal(classifyMerchant('Buku Mentari Depok',history,labels)?.categoryId,'book');
assert.equal(classifyMerchant('Bengkel Jaya',history,labels),null);
const server = await preview({preview:{host:'127.0.0.1',port:4199,strictPort:true}});
let browser;
try {
  browser = await chromium.launch({channel:'chrome',headless:true});
  const context = await browser.newContext({viewport:{width:390,height:844}});
  const page = await context.newPage();
  page.setDefaultTimeout(10000);
  const errors = [];
  page.on('pageerror',e => errors.push(e.message));
  const url = 'http://127.0.0.1:4199';
  await page.goto(url);
  await page.locator('.ledger-balance').waitFor();
  assert.equal(await page.locator('.ledger-balance').textContent(),'Rp 0');
  const oldTx = {id:'old', amount:100000, type:'income', date:'2024-01-03', categoryId:'cat-9', categoryName:'Gaji', merchant:'Gaji lama', source:'manual'};
  await page.evaluate(tx => localStorage.setItem('kantongku_transactions','ENC_v1:' + btoa(encodeURIComponent(JSON.stringify([tx])))),oldTx);
  await page.reload();
  await page.getByText('Gaji lama',{exact:true}).waitFor();
  assert.equal(await page.locator('.ledger-balance').textContent(),'Rp 100.000');
  assert.ok(await page.evaluate(() => localStorage.getItem('kantongku_transactions').startsWith('KK2:')));
  await page.evaluate(() => navigator.serviceWorker.ready.then(() => true));
  await page.waitForFunction(() => !!navigator.serviceWorker.controller);
  await context.setOffline(true);
  await page.reload();
  await page.getByRole('button',{name:'Pindai struk',exact:true}).click();
  await page.getByText('Pemindai siap dipakai offline').waitFor();
  const photo = await page.evaluate(() => {
    const canvas = document.createElement('canvas');
    canvas.width=820; canvas.height=500;
    const ctx=canvas.getContext('2d');
    ctx.fillStyle='white'; ctx.fillRect(0,0,820,500);
    ctx.font='32px monospace'; ctx.fillStyle='black';
    ['TOKO MELATI','16/12/2026','Sabun 12.000','Beras 13.000','GRAND TOTAL 25.000'].forEach((line,i)=>ctx.fillText(line,40,60+70*i));
    return canvas.toDataURL().split(',')[1];
  });
  await page.locator('#receipt-file-input').setInputFiles({name:'receipt.png',mimeType:'image/png',buffer:Buffer.from(photo,'base64')});
  await page.getByText('Koreksi & Konfirmasi Transaksi').waitFor({timeout:60000});
  assert.equal(await page.locator('input[type=number]').inputValue(),'25000');
  assert.equal(await page.locator('input[type=date]').inputValue(),'2026-12-16');
  await page.getByRole('button',{name:'Simpan Transaksi Keuangan'}).click();
  await page.getByRole('button',{name:'Beranda',exact:true}).click();
  assert.equal(await page.locator('.ledger-balance').textContent(),'Rp 75.000');
  await page.reload();
  await page.getByText('TOKO MELATI',{exact:true}).waitFor();
  await page.getByTitle('Pengaturan & Data').click();
  const downloaded = page.waitForEvent('download');
  await page.getByText('Ekspor JSON',{exact:true}).click();
  const backup = JSON.parse(await (await import('node:fs/promises')).readFile(await (await downloaded).path(),'utf8'));
  assert.equal(backup.transactions.length,2);
  assert.equal(backup.security,undefined);
  backup.transactions[0].merchant = 'Pemulihan teruji';
  page.once('dialog',dialog => dialog.accept());
  await page.locator('#import-json-file').setInputFiles({name:'backup.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(backup))});
  await page.getByText('Data berhasil diimpor!').waitFor();
  await page.reload();
  await page.getByText('Pemulihan teruji',{exact:true}).waitFor();
  await page.getByTitle('Pengaturan & Data').click();
  await page.getByPlaceholder(/Set 4-Digit PIN/).fill('6372');
  await page.getByRole('button',{name:'Aktifkan PIN',exact:true}).click();
  await page.getByText('PIN Security Berhasil Diaktifkan!').waitFor();
  await page.reload();
  await page.getByText('KantongKu Terkunci').waitFor();
  assert.equal(await page.locator('.ledger-balance').count(),0);
  for (const digit of '0000') await page.getByRole('button',{name:digit,exact:true}).click();
  await page.getByText('PIN salah. Coba lagi.').waitFor();
  for (const digit of '6372') await page.getByRole('button',{name:digit,exact:true}).click();
  await page.getByText('Pemulihan teruji',{exact:true}).waitFor();
  await page.getByRole('button',{name:'Impor mutasi',exact:true}).click();
  await page.getByRole('button',{name:'Tambah Akun Baru'}).click();
  await page.getByPlaceholder('Contoh: BCA Tabungan Utama').fill('Rekening uji');
  await page.getByPlaceholder('Contoh: 8830192841').fill('0000');
  await page.getByPlaceholder('Contoh: 5000000').fill('0');
  await page.getByRole('button',{name:'Tambah Akun',exact:true}).click();
  await page.getByLabel('Akun',{exact:true}).selectOption({index:1});
  const csv = {name:'mutasi.csv',mimeType:'text/csv',buffer:Buffer.from('Tanggal;Keterangan;Debit;Kredit\n2026-12-16;Belanja lama;25.000,00;\n2026-12-16;Transfer baru;;50.000')};
  const upload = page.getByLabel('File mutasi CSV');
  await upload.setInputFiles(csv);
  const matching = page.getByLabel('Tindakan untuk Belanja lama');
  assert.equal(await matching.inputValue(),'skip');
  await matching.selectOption({label:'Cocokkan dengan Pemulihan teruji'});
  await page.getByRole('button',{name:'Simpan pilihan (2)'}).click();
  await page.getByText('1 transaksi ditambahkan, 1 dicocokkan.').waitFor();
  await upload.setInputFiles(csv);
  await page.getByText('Sudah diimpor').first().waitFor();
  assert.equal(await page.getByText('Sudah diimpor').count(),2);
  await page.getByRole('button',{name:'Beranda',exact:true}).click();
  assert.equal(await page.locator('.ledger-balance').textContent(),'Rp 125.000');
  assert.deepEqual(errors,[]);
  console.log('PASS parser, fresh ledger, legacy migration, offline reload, offline image OCR, persisted balance, backup restore, PIN lock, CSV import and reconciliation');
} finally {
  await browser?.close();
  await new Promise(resolve => server.httpServer.close(resolve));
}
