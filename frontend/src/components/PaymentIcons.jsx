const paymentMethods = [
  { id: "esewa", label: "eSewa", icon: "/icons/esewa.svg" },
  { id: "khalti", label: "khalti", icon: "/icons/khalti.svg" },
  { id: "visa", label: "visa", icon: "/icons/visa.svg" },
  { id: "mastercard", label: "Mastercard" },
  //   { id: "esewa", label: "eSewa", icon: "/icons/esewa.svg" },
];

export default function PaymentIcons() {
  return (
    <ul className="flex flex-wrap items-center gap-2">
      {paymentMethods.map((method) => (
        <li key={method.id} className="inline-flex items-center justify-center">
          <span
            role="img"
            aria-label={`${method.label} payment accepted`}
            className="inline-flex items-center justify-center"
          >
            <img
              src={method.icon}
              alt={method.label}
              className="mx-[2px] h-[26px] w-[42px] object-contain"
            />
          </span>
        </li>
      ))}
    </ul>
  );
}
