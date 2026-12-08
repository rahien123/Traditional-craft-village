import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { registerBodySchema, loginBodySchema } from '../../src/modules/auth/auth.validator.js';

describe('Unit Test: auth.validator.js', () => {
  describe('registerBodySchema', () => {
    it('chấp nhận đăng ký BUYER hợp lệ và chuẩn hoá email trim + lowercase', () => {
      const parsed = registerBodySchema.parse({
        email: '  Buyer.Test@UET.VNU.EDU.VN  ',
        password: 'StrongPassword123',
        fullName: '  Nguyễn Văn A  ',
        phone: '0912345678',
        role: 'BUYER',
      });

      assert.strictEqual(parsed.email, 'buyer.test@uet.vnu.edu.vn');
      assert.strictEqual(parsed.fullName, 'Nguyễn Văn A');
      assert.strictEqual(parsed.role, 'BUYER');
    });

    it('chấp nhận đăng ký ARTISAN hợp lệ kèm shopName và các trường tuỳ chọn', () => {
      const parsed = registerBodySchema.parse({
        email: 'gom.thanhha@vcraft.vn',
        password: 'StrongPassword123',
        fullName: 'Nguyễn Văn An',
        phone: '+84912345678',
        role: 'ARTISAN',
        shopName: 'Xưởng Gốm Thanh Hà',
        address: 'Xóm 3, Bát Tràng',
        craftSpecialty: 'Gốm men lam',
      });

      assert.strictEqual(parsed.role, 'ARTISAN');
      assert.strictEqual(parsed.shopName, 'Xưởng Gốm Thanh Hà');
    });

    it('từ chối đăng ký ADMIN hoặc role không hợp lệ', () => {
      const res = registerBodySchema.safeParse({
        email: 'hacker@vcraft.vn',
        password: 'StrongPassword123',
        fullName: 'Admin Fake',
        role: 'ADMIN',
      });
      assert.strictEqual(res.success, false);
    });

    it('từ chối BUYER gửi kèm field của xưởng (.strict())', () => {
      const res = registerBodySchema.safeParse({
        email: 'buyer@vcraft.vn',
        password: 'StrongPassword123',
        fullName: 'Người Mua',
        role: 'BUYER',
        shopName: 'Xưởng lén gửi kèm',
      });
      assert.strictEqual(res.success, false);
    });

    it('từ chối ARTISAN thiếu shopName', () => {
      const res = registerBodySchema.safeParse({
        email: 'artisan@vcraft.vn',
        password: 'StrongPassword123',
        fullName: 'Nghệ Nhân',
        role: 'ARTISAN',
      });
      assert.strictEqual(res.success, false);
    });

    it('kiểm tra độ dài mật khẩu (8-72) và định dạng số điện thoại Việt Nam', () => {
      const shortPass = registerBodySchema.safeParse({
        email: 'buyer@vcraft.vn',
        password: '123',
        fullName: 'Người Mua',
        role: 'BUYER',
      });
      assert.strictEqual(shortPass.success, false);

      const badPhone = registerBodySchema.safeParse({
        email: 'buyer@vcraft.vn',
        password: 'StrongPassword123',
        fullName: 'Người Mua',
        phone: '12345',
        role: 'BUYER',
      });
      assert.strictEqual(badPhone.success, false);
    });
  });

  describe('loginBodySchema', () => {
    it('chấp nhận email + password và từ chối trường lạ', () => {
      const parsed = loginBodySchema.parse({
        email: '  Admin@VCRAFT.VN ',
        password: '1',
      });
      assert.strictEqual(parsed.email, 'admin@vcraft.vn');

      const extraField = loginBodySchema.safeParse({
        email: 'admin@vcraft.vn',
        password: '123',
        rememberMe: true,
      });
      assert.strictEqual(extraField.success, false);
    });
  });
});
