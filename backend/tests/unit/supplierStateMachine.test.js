const { nextStatus, TRANSITIONS } = require("../../src/domain/supplierStateMachine");
const { AppError } = require("../../src/errors/AppError");

describe("supplierStateMachine — nextStatus", () => {
  // Valid transitions
  test("DRAFT + submit → PENDING_APPROVAL", () => {
    expect(nextStatus("DRAFT", "submit")).toBe("PENDING_APPROVAL");
  });

  test("PENDING_APPROVAL + approve → APPROVED", () => {
    expect(nextStatus("PENDING_APPROVAL", "approve")).toBe("APPROVED");
  });

  test("PENDING_APPROVAL + reject → REJECTED", () => {
    expect(nextStatus("PENDING_APPROVAL", "reject")).toBe("REJECTED");
  });

  // Invalid transitions — table-driven
  const invalidCases = [
    ["DRAFT",            "approve"],
    ["DRAFT",            "reject"],
    ["PENDING_APPROVAL", "submit"],
    ["APPROVED",         "submit"],
    ["APPROVED",         "approve"],
    ["APPROVED",         "reject"],
    ["REJECTED",         "submit"],
    ["REJECTED",         "approve"],
    ["REJECTED",         "reject"],
    ["DRAFT",            "nonexistent"],
  ];

  test.each(invalidCases)(
    "throws INVALID_STATUS_TRANSITION for %s + %s",
    (status, action) => {
      expect(() => nextStatus(status, action)).toThrow(
        expect.objectContaining({ code: "INVALID_STATUS_TRANSITION", statusCode: 409 })
      );
    }
  );
});
