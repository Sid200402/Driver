/**
 * Copyright (c) 2025 Webapp Software Solutions. All rights reserved.
 * This file belongs to Webapp Software Solutions and is proprietary and confidential.
 * Unauthorized copying of this file, via any medium is strictly prohibited.
 * Website: https://webappssoft.com
 */

import PDFDocument = require('pdfkit');
import * as QRCode from 'qrcode';
import * as https from 'https';
import * as http from 'http';

const CW = 3.375 * 72; // 243 pt  (CR80 card width)
const CH = 2.125 * 72; // 153 pt  (CR80 card height)

const BLUE_DARK  = '#1a237e';
const BLUE_MID   = '#3949ab';
const GOLD       = '#ffb300';
const WHITE      = '#ffffff';
const BLACK      = '#000000';
const LIGHT_BLUE = '#e8eaf6';

export interface IdCardSideResult {
  data: string;
  contentType: string;
  filename: string;
}

export interface IdCardBothSidesResult {
  front: IdCardSideResult;
  back: IdCardSideResult;
}

// ── helpers ──────────────────────────────────────────────────────────────────

function buildData(account: any) {
  const sd          = account.staffDetail ?? null;
  const firstName   = sd?.firstName  || 'N/A';
  const lastName    = sd?.lastName   || 'N/A';
  const fullName    = sd ? `${firstName} ${lastName}` : (account.email || account.userId || 'N/A');
  const designation = account.roles === 'ADMIN'    ? 'Administrator'
                    : account.roles === 'SUBADMIN' ? 'Sub Administrator'
                    : (sd?.designation?.name || account.roles || 'Staff');
  const employeeId  = sd?.employeeId    || account.userId  || 'N/A';
  const dob         = sd?.dateOfBirth   ? new Date(sd.dateOfBirth).toLocaleDateString('en-GB') : 'N/A';
  const phone       = account.phoneNumber || sd?.phone || 'N/A';
  const email       = account.email       || sd?.email || 'N/A';
  const address     = sd?.address || 'N/A';
  const shortId     = account.id.substring(0, 8).toUpperCase();
  const role        = (account.roles || 'STAFF').toUpperCase();
  const photo       = sd?.profilePicture || null;
  return { firstName, lastName, fullName, designation, employeeId, dob, phone, email, address, shortId, role, photo };
}

function fetchBuffer(url: string): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    const client = url.startsWith('https') ? https : http;
    client.get(url, (res) => {
      const chunks: Buffer[] = [];
      res.on('data', (c: Buffer) => chunks.push(c));
      res.on('end', () => resolve(Buffer.concat(chunks)));
      res.on('error', reject);
    }).on('error', reject);
  });
}

function pdfToBuffer(doc: PDFKit.PDFDocument): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    const chunks: Buffer[] = [];
    doc.on('data', (c: Buffer) => chunks.push(c));
    doc.on('end', () => resolve(Buffer.concat(chunks)));
    doc.on('error', reject);
    doc.end();
  });
}

// ── front card drawing ───────────────────────────────────────────────────────

async function drawFront(doc: PDFKit.PDFDocument, account: any, settings: any) {
  const d       = buildData(account);
  const headerH = 40;
  const footerH = 18;
  const footerY = CH - footerH;

  // background
  doc.rect(0, 0, CW, CH).fill(WHITE);

  // header
  doc.rect(0, 0, CW, headerH).fill(BLUE_DARK);
  doc.rect(0, headerH, CW, 2).fill(GOLD);

  // footer
  doc.rect(0, footerY, CW, footerH).fill(BLUE_MID);

  // border
  doc.rect(1, 1, CW - 2, CH - 2).stroke(BLUE_DARK);

  // logo or letter
  if (settings.logoUrl) {
    try {
      const logoBuf = await fetchBuffer(settings.logoUrl);
      doc.image(logoBuf, 4, 4, { width: 32, height: 32 });
    } catch {
      doc.fillColor(WHITE).fontSize(14).font('Helvetica-Bold')
         .text(settings.companyName.charAt(0).toUpperCase(), 4, 12, { width: 32, align: 'center', lineBreak: false });
    }
  } else {
    doc.fillColor(WHITE).fontSize(14).font('Helvetica-Bold')
       .text(settings.companyName.charAt(0).toUpperCase(), 4, 12, { width: 32, align: 'center', lineBreak: false });
  }

  // header text (offset right of logo)
  doc.fillColor(WHITE).fontSize(8).font('Helvetica-Bold')
     .text(settings.companyName.toUpperCase(), 40, 10, { width: CW - 90, lineBreak: false });
  doc.fillColor(WHITE).fontSize(5.5).font('Helvetica')
     .text(settings.companyWebsite || 'Employee Identity Card', 40, 22, { width: CW - 90, lineBreak: false });

  // ID CARD badge
  doc.rect(CW - 44, 12, 38, 12).fill('rgba(255,255,255,0.2)');
  doc.fillColor(WHITE).fontSize(6).font('Helvetica-Bold')
     .text('ID CARD', CW - 44, 15, { width: 38, align: 'center', lineBreak: false });

  // footer text
  doc.fillColor(WHITE).fontSize(5).font('Helvetica-Bold')
     .text(`REF: ${d.shortId}`, 6, footerY + 5, { lineBreak: false });
  doc.fillColor(WHITE).fontSize(5).font('Helvetica')
     .text('Valid Until Further Notice', 0, footerY + 5, { width: CW - 6, align: 'right', lineBreak: false });

  // body
  const bodyTop  = headerH + 2 + 6;
  const bodyLeft = 8;
  const photoW   = 48;
  const photoH   = 56;

  // photo box
  doc.rect(bodyLeft, bodyTop, photoW, photoH).fill(LIGHT_BLUE).stroke(BLUE_DARK);

  if (d.photo) {
    try {
      const photoBuf = await fetchBuffer(d.photo);
      doc.image(photoBuf, bodyLeft, bodyTop, { width: photoW, height: photoH });
    } catch { /* keep placeholder */ }
  }

  // role chip
  const chipY = bodyTop + photoH + 3;
  doc.rect(bodyLeft, chipY, photoW, 9).fill(BLUE_DARK);
  doc.fillColor(WHITE).fontSize(5).font('Helvetica-Bold')
     .text(d.role, bodyLeft, chipY + 2, { width: photoW, align: 'center', lineBreak: false });

  // info column
  const infoX = bodyLeft + photoW + 8;
  const infoW = CW - infoX - 6;
  let   iy    = bodyTop;

  doc.fillColor(BLACK).fontSize(9).font('Helvetica-Bold')
     .text(d.fullName.toUpperCase(), infoX, iy, { width: infoW, lineBreak: false });
  iy += 12;

  doc.fillColor(BLUE_DARK).fontSize(7).font('Helvetica-Bold')
     .text(String(d.designation), infoX, iy, { width: infoW, lineBreak: false });
  iy += 10;

  doc.moveTo(infoX, iy).lineTo(infoX + infoW, iy).stroke(BLACK);
  iy += 4;

  const fields = [
    { label: 'EMP ID',  value: d.employeeId },
    { label: 'DOB',     value: d.dob        },
    { label: 'PHONE',   value: d.phone      },
    { label: 'EMAIL',   value: d.email      },
    { label: 'ADDRESS', value: d.address    },
  ];

  for (const f of fields) {
    doc.fillColor(BLACK).fontSize(6).font('Helvetica-Bold')
       .text(f.label, infoX, iy, { width: 34, lineBreak: false });
    doc.fillColor(BLACK).fontSize(6).font('Helvetica')
       .text(String(f.value), infoX + 34, iy, { width: infoW - 34, lineBreak: false });
    iy += 10;
  }
}

// ── back card drawing ────────────────────────────────────────────────────────

async function drawBack(doc: PDFKit.PDFDocument, account: any, settings: any, qrBuf: Buffer) {
  const d       = buildData(account);
  const headerH = 40;
  const footerH = 18;
  const footerY = CH - footerH;

  doc.rect(0, 0, CW, CH).fill(WHITE);
  doc.rect(0, 0, CW, headerH).fill(BLUE_DARK);
  doc.rect(0, headerH, CW, 2).fill(GOLD);
  doc.rect(0, footerY, CW, footerH).fill(BLUE_MID);
  doc.rect(1, 1, CW - 2, CH - 2).stroke(BLUE_DARK);

  doc.fillColor(WHITE).fontSize(9).font('Helvetica-Bold')
     .text(settings.companyName.toUpperCase(), 0, 10, { width: CW, align: 'center', lineBreak: false });
  doc.fillColor(WHITE).fontSize(5.5).font('Helvetica')
     .text(settings.companyAddress || 'Employee Identity Card', 0, 22, { width: CW, align: 'center', lineBreak: false });

  doc.fillColor(WHITE).fontSize(5).font('Helvetica')
     .text(`Issued: ${new Date().toLocaleDateString('en-GB')}`, 6, footerY + 5, { lineBreak: false });
  doc.fillColor(WHITE).fontSize(5).font('Helvetica')
     .text('Valid Until Further Notice', 0, footerY + 5, { width: CW - 6, align: 'right', lineBreak: false });

  const bodyTop  = headerH + 2 + 6;
  const bodyLeft = 8;
  const qrSize   = 64;
  const qrY      = bodyTop + (footerY - bodyTop - qrSize) / 2;

  doc.image(qrBuf, bodyLeft, qrY, { width: qrSize, height: qrSize });
  doc.fillColor(BLACK).fontSize(5).font('Helvetica-Bold')
     .text('SCAN TO VERIFY', bodyLeft, qrY + qrSize + 2, { width: qrSize, align: 'center', lineBreak: false });

  const rightX = bodyLeft + qrSize + 10;
  const rightW = CW - rightX - 6;
  let   ry     = bodyTop;

  doc.fillColor(BLACK).fontSize(7).font('Helvetica-Bold')
     .text('COMPANY CONTACT', rightX, ry, { width: rightW, lineBreak: false });
  ry += 10;

  doc.moveTo(rightX, ry).lineTo(rightX + rightW, ry).stroke(BLACK);
  ry += 5;

  const contacts = [
    settings.companyPhone   ? { l: 'PHONE', v: settings.companyPhone   } : null,
    settings.companyEmail   ? { l: 'EMAIL', v: settings.companyEmail   } : null,
    settings.companyWebsite ? { l: 'WEB',   v: settings.companyWebsite } : null,
  ].filter(Boolean) as { l: string; v: string }[];

  for (const c of contacts) {
    doc.fillColor(BLACK).fontSize(6).font('Helvetica-Bold')
       .text(c.l, rightX, ry, { width: 28, lineBreak: false });
    doc.fillColor(BLACK).fontSize(6).font('Helvetica')
       .text(c.v, rightX + 28, ry, { width: rightW - 28, lineBreak: false });
    ry += 10;
  }

  ry += 4;
  doc.fillColor('#546e7a').fontSize(5).font('Helvetica')
     .text(`This card is the property of ${settings.companyName}. If found, please return it.`, rightX, ry, { width: rightW });
}

// ── public API ───────────────────────────────────────────────────────────────

export async function generateIdCardBothSides(account: any, settings: any): Promise<IdCardBothSidesResult> {
  const sd        = account.staffDetail ?? null;
  const firstName = sd?.firstName || 'N/A';
  const lastName  = sd?.lastName  || 'N/A';
  const base      = `${firstName}_${lastName}`;
  const d         = buildData(account);

  const qrData = JSON.stringify({ id: account.id, name: d.fullName, role: account.roles, empId: d.employeeId, phone: d.phone, email: d.email });
  const qrBuf  = await QRCode.toBuffer(qrData, { width: 80, margin: 1, type: 'png' });

  // front PDF
  const frontDoc = new PDFDocument({ size: [CW, CH], margin: 0, autoFirstPage: true });
  await drawFront(frontDoc, account, settings);
  const frontBuf = await pdfToBuffer(frontDoc);

  // back PDF
  const backDoc = new PDFDocument({ size: [CW, CH], margin: 0, autoFirstPage: true });
  await drawBack(backDoc, account, settings, qrBuf);
  const backBuf = await pdfToBuffer(backDoc);

  return {
    front: { data: frontBuf.toString('base64'), contentType: 'application/pdf', filename: `${base}_front.pdf` },
    back:  { data: backBuf.toString('base64'),  contentType: 'application/pdf', filename: `${base}_back.pdf`  },
  };
}

export async function generateIdCardCombined(account: any, settings: any): Promise<{ data: Buffer; contentType: string; filename: string }> {
  const sd        = account.staffDetail ?? null;
  const firstName = sd?.firstName || 'N/A';
  const lastName  = sd?.lastName  || 'N/A';
  const d         = buildData(account);

  const qrData = JSON.stringify({ id: account.id, name: d.fullName, role: account.roles, empId: d.employeeId, phone: d.phone, email: d.email });
  const qrBuf  = await QRCode.toBuffer(qrData, { width: 80, margin: 1, type: 'png' });

  // single PDF with front (page 1) + back (page 2)
  const doc = new PDFDocument({ size: [CW, CH], margin: 0, autoFirstPage: true });
  await drawFront(doc, account, settings);
  doc.addPage({ size: [CW, CH], margin: 0 });
  await drawBack(doc, account, settings, qrBuf);

  const data = await pdfToBuffer(doc);
  return {
    data,
    contentType: 'application/pdf',
    filename: `${firstName}_${lastName}_id_card.pdf`,
  };
}
