import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  createBatchBodySchema,
  updateBatchBodySchema,
  createLogBodySchema,
  updateLogBodySchema,
  traceBatchCodeParamsSchema,
} from '../../src/modules/batches/batches.validator.js';
import { generateBatchCode } from '../../src/modules/batches/batches.service.js';
import { buildTraceUrl, generateBatchQr } from '../../src/infrastructure/qr/qr.service.js';

describe('Unit Test: batches.validator.js & QR/batchCode', () => {
  it('createBatchBodySchema từ chối null ở startDate (tránh bẫy z.coerce.date của Zod 3)', () => {
    const nullStart = createBatchBodySchema.safeParse({
      title: 'Lô gốm test',
      startDate: null,
    });
    assert.strictEqual(nullStart.success, false);

    const emptyStart = createBatchBodySchema.safeParse({
      title: 'Lô gốm test',
      startDate: '',
    });
    assert.strictEqual(emptyStart.success, false);
  });

  it('createBatchBodySchema cho phép completedDate là null và kiểm tra completedDate >= startDate', () => {
    const okNull = createBatchBodySchema.parse({
      title: 'Lô gốm tháng 12',
      startDate: '2026-12-01T00:00:00.000Z',
      completedDate: null,
    });
    assert.ok(okNull.startDate instanceof Date);
    assert.strictEqual(okNull.completedDate, null);

    const badOrder = createBatchBodySchema.safeParse({
      title: 'Lô gốm tháng 12',
      startDate: '2026-12-10T00:00:00.000Z',
      completedDate: '2026-12-01T00:00:00.000Z',
    });
    assert.strictEqual(badOrder.success, false);
  });

  it('updateBatchBodySchema yêu cầu ít nhất 1 trường và từ chối startDate=null', () => {
    assert.strictEqual(updateBatchBodySchema.safeParse({}).success, false);
    assert.strictEqual(updateBatchBodySchema.safeParse({ startDate: null }).success, false);
    assert.strictEqual(updateBatchBodySchema.safeParse({ completedDate: null }).success, true);
  });

  it('createLogBodySchema & updateLogBodySchema kiểm tra stepOrder (1..100), loggedAt không được null và regex imageUrl', () => {
    const validLog = createLogBodySchema.parse({
      stepOrder: 1,
      stageName: 'Nhào đất sét',
      description: 'Lọc tạp chất kỹ',
      imageUrl: '/uploads/full/9b1deb4d-3b7d-4bad-9bdd-2b0d7b3dcb6d.webp',
    });
    assert.strictEqual(validLog.stepOrder, 1);

    assert.strictEqual(
      createLogBodySchema.safeParse({ stepOrder: 0, stageName: 'Bước 0' }).success,
      false
    );
    assert.strictEqual(
      createLogBodySchema.safeParse({ stepOrder: 1, stageName: 'Bước 1', loggedAt: null }).success,
      false
    );
    assert.strictEqual(updateLogBodySchema.safeParse({}).success, false);
  });

  it('traceBatchCodeParamsSchema kiểm tra batchCode không rỗng', () => {
    assert.deepStrictEqual(traceBatchCodeParamsSchema.parse({ batchCode: 'VCRAFT-K7Q2M9XB' }), {
      batchCode: 'VCRAFT-K7Q2M9XB',
    });
    assert.strictEqual(traceBatchCodeParamsSchema.safeParse({ batchCode: '   ' }).success, false);
  });

  it('generateBatchCode sinh mã VCRAFT- + 8 ký tự chuẩn không chứa 0/O/1/I', () => {
    for (let i = 0; i < 30; i += 1) {
      const code = generateBatchCode();
      assert.match(code, /^VCRAFT-[ABCDEFGHJKLMNPQRSTUVWXYZ23456789]{8}$/);
    }
  });

  it('qr.service.js sinh traceUrl và DataURL PNG Base64 hợp lệ', async () => {
    const batchCode = 'VCRAFT-K7Q2M9XB';
    const traceUrl = buildTraceUrl(batchCode);
    assert.ok(traceUrl.endsWith(`/trace/${batchCode}`));

    const qr = await generateBatchQr(batchCode);
    assert.strictEqual(qr.traceUrl, traceUrl);
    assert.ok(qr.qrCodeDataUrl.startsWith('data:image/png;base64,'));
  });
});
