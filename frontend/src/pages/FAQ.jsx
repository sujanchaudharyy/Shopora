import { useState } from "react";

const faqData = [
  {
    question: "How can I place an order?",
    answer:
      "Browse products, add your desired items to the cart, and proceed to checkout. Enter your delivery details and confirm your order.",
  },
  {
    question: "Do I need an account to place an order?",
    answer:
      "You need to log in to your Shopora account before completing checkout.",
  },
  {
    question: "What payment methods are available?",
    answer:
      "Cash on Delivery (COD) is currently available. More payment options may be added in the future.",
  },
  {
    question: "How can I track my order?",
    answer:
      "Log in to your account and visit Order History to view your orders and their current status.",
  },
  {
    question: "Can I cancel my order?",
    answer:
      "Please contact our support team as soon as possible to request an order cancellation. Cancellation depends on the order's current status.",
  },
  {
    question: "What should I do if I receive a damaged product?",
    answer:
      "Contact our support team with your order details and information about the damaged product.",
  },
  {
    question: "How can I change my delivery address?",
    answer:
      "Contact our support team as soon as possible if you need to change your delivery address after placing an order.",
  },
];

export default function FAQ() {
  const [activeIndex, setActiveIndex] = useState(null);

  const toggleFAQ = (index) => {
    setActiveIndex(activeIndex === index ? null : index);
  };

  return (
    <div className="min-h-screen bg-gray-50 px-4 py-12">
      <div className="mx-auto max-w-4xl">
        <div className="mb-10 text-center">
          <p className="mb-2 font-semibold text-blue-600">HELP CENTER</p>
          <h1 className="text-3xl font-bold text-gray-900 md:text-4xl">
            Frequently Asked Questions
          </h1>
          <p className="mt-3 text-gray-600">
            Find answers to common questions about shopping with Shopora.
          </p>
        </div>

        <div className="space-y-4">
          {faqData.map((faq, index) => (
            <div
              key={index}
              className="overflow-hidden rounded-xl border border-gray-200 bg-white shadow-sm"
            >
              <button
                type="button"
                onClick={() => toggleFAQ(index)}
                aria-expanded={activeIndex === index}
                className="flex w-full items-center justify-between gap-4 p-5 text-left font-semibold text-gray-900 hover:bg-gray-50"
              >
                <span>{faq.question}</span>
                <span className="text-xl text-blue-600">
                  {activeIndex === index ? "−" : "+"}
                </span>
              </button>

              {activeIndex === index && (
                <div className="border-t border-gray-100 px-5 py-4 leading-7 text-gray-600">
                  {faq.answer}
                </div>
              )}
            </div>
          ))}
        </div>

        <div className="mt-10 rounded-xl bg-blue-50 p-6 text-center">
          <h2 className="text-lg font-bold text-gray-900">
            Still have questions?
          </h2>
          <p className="mt-2 text-gray-600">
            Our support team is ready to help.
          </p>
          <a
            href="/contact"
            className="mt-4 inline-block rounded-lg bg-blue-600 px-6 py-3 font-semibold text-white hover:bg-blue-700"
          >
            Contact Us
          </a>
        </div>
      </div>
    </div>
  );
}
