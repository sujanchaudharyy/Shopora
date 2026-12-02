export default function ShippingPolicy() {
  return (
    <div className="min-h-screen bg-gray-50 px-4 py-12">
      <div className="mx-auto max-w-4xl">
        <div className="mb-10 text-center">
          <p className="mb-2 font-semibold text-blue-600">
            SHOPORA INFORMATION
          </p>
          <h1 className="text-3xl font-bold text-gray-900 md:text-4xl">
            Shipping Policy
          </h1>
          <p className="mt-3 text-gray-600">
            Information about how we deliver your orders.
          </p>
        </div>

        <div className="space-y-8 rounded-2xl bg-white p-6 shadow-sm md:p-10">
          <section>
            <h2 className="mb-3 text-xl font-bold text-gray-900">
              1. Order Processing
            </h2>
            <p className="leading-7 text-gray-600">
              After you place an order, Shopora will process your order and
              prepare it for delivery. Processing times may vary depending on
              product availability and order volume.
            </p>
          </section>

          <section>
            <h2 className="mb-3 text-xl font-bold text-gray-900">
              2. Delivery Locations
            </h2>
            <p className="leading-7 text-gray-600">
              Delivery availability depends on your location and our delivery
              service coverage. Please provide a complete and accurate shipping
              address when placing your order.
            </p>
          </section>

          <section>
            <h2 className="mb-3 text-xl font-bold text-gray-900">
              3. Delivery Time
            </h2>
            <p className="leading-7 text-gray-600">
              Estimated delivery time depends on your location, product
              availability, and courier operations. We will provide order status
              updates when available.
            </p>
          </section>

          <section>
            <h2 className="mb-3 text-xl font-bold text-gray-900">
              4. Shipping Charges
            </h2>
            <p className="leading-7 text-gray-600">
              Any applicable shipping charges will be displayed during checkout
              or communicated before the order is confirmed.
            </p>
          </section>

          <section>
            <h2 className="mb-3 text-xl font-bold text-gray-900">
              5. Delivery Delays
            </h2>
            <p className="leading-7 text-gray-600">
              Delivery may be delayed due to weather, public holidays,
              transportation issues, or other circumstances outside our control.
            </p>
          </section>

          <section>
            <h2 className="mb-3 text-xl font-bold text-gray-900">
              6. Incorrect Address
            </h2>
            <p className="leading-7 text-gray-600">
              Customers are responsible for providing accurate contact and
              delivery information. Contact our support team as soon as possible
              if you notice an error in your address.
            </p>
          </section>

          <section>
            <h2 className="mb-3 text-xl font-bold text-gray-900">
              7. Need Help?
            </h2>
            <p className="leading-7 text-gray-600">
              If you have questions about your delivery, please visit our
              Contact Us page and provide your order details.
            </p>
          </section>

          <p className="border-t border-gray-100 pt-5 text-sm text-gray-500">
            Please review this policy and update it to reflect Shopora's actual
            delivery arrangements before publishing.
          </p>
        </div>
      </div>
    </div>
  );
}
