const {
  assertNotSelfApproval,
  assertRejectionReasonProvided,
  normalizeVatId,
} = require("../../src/domain/supplierRules");

describe("supplierRules — assertNotSelfApproval", () => {
  test("throws SELF_APPROVAL_NOT_ALLOWED when createdBy === actingUserId", () => {
    const supplier = { createdBy: "user-anna" };
    expect(() => assertNotSelfApproval(supplier, "user-anna")).toThrow(
      expect.objectContaining({ code: "SELF_APPROVAL_NOT_ALLOWED", statusCode: 403 })
    );
  });

  test("does not throw when createdBy !== actingUserId", () => {
    const supplier = { createdBy: "user-anna" };
    expect(() => assertNotSelfApproval(supplier, "user-max")).not.toThrow();
  });
});

describe("supplierRules — assertRejectionReasonProvided", () => {
  test("throws REJECTION_REASON_REQUIRED on empty string", () => {
    expect(() => assertRejectionReasonProvided("")).toThrow(
      expect.objectContaining({ code: "REJECTION_REASON_REQUIRED", statusCode: 400 })
    );
  });

  test("throws REJECTION_REASON_REQUIRED on whitespace-only string", () => {
    expect(() => assertRejectionReasonProvided("   ")).toThrow(
      expect.objectContaining({ code: "REJECTION_REASON_REQUIRED" })
    );
  });

  test("throws REJECTION_REASON_REQUIRED on undefined", () => {
    expect(() => assertRejectionReasonProvided(undefined)).toThrow(
      expect.objectContaining({ code: "REJECTION_REASON_REQUIRED" })
    );
  });

  test("does not throw when reason has meaningful content", () => {
    expect(() => assertRejectionReasonProvided("Not eligible")).not.toThrow();
  });
});

describe("supplierRules — normalizeVatId", () => {
  test("trims leading and trailing whitespace", () => {
    expect(normalizeVatId("  DE123  ")).toBe("DE123");
  });

  test("converts to uppercase", () => {
    expect(normalizeVatId("de123abc")).toBe("DE123ABC");
  });

  test("trims AND uppercases together", () => {
    expect(normalizeVatId("  gb987xyz  ")).toBe("GB987XYZ");
  });

  test("already-normalized value is unchanged", () => {
    expect(normalizeVatId("GB987XYZ")).toBe("GB987XYZ");
  });
});
