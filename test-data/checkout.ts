export interface CheckoutInfo {
  firstName: string;
  lastName: string;
  postalCode: string;
}

// Valid checkout customer used in happy-path tests.
// Kept separate from users.ts because this is shipping/billing information,
// not authentication information. Mixing them would confuse the intent.
export const checkoutData = {
  valid: {
    firstName: "John",
    lastName: "Doe",
    postalCode: "12345",
  } satisfies CheckoutInfo,
};
