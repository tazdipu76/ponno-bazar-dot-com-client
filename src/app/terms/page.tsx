import Link from "next/link";

export default function TermsPage() {
  return (
    <div className="mx-auto w-full max-w-3xl px-4 py-14 sm:px-6">
      <h1 className="text-fluid-h1 font-extrabold tracking-tight">Terms of Use</h1>
      <p className="mt-3 text-muted-foreground">
        Last updated: December 2026. These terms govern your use of
        Ponno-Bazar.com.
      </p>
      <div className="mt-8 space-y-8">
        <section>
          <h2 className="text-fluid-h2 font-bold">1. Using Ponno-Bazar.com</h2>
          <p className="mt-2 leading-relaxed text-muted-foreground">
            Ponno-Bazar.com is a community marketplace for buying and selling
            pre-owned goods. By creating an account or using the marketplace,
            you agree to these terms. You are responsible for the accuracy of
            your listings, profile information, and communications with other
            members.
          </p>
        </section>
        <section>
          <h2 className="text-fluid-h2 font-bold">2. Accounts and Roles</h2>
          <p className="mt-2 leading-relaxed text-muted-foreground">
            Buyers can register immediately. Sellers must be approved by an
            administrator before publishing listings, and seller accounts that
            are pending or rejected cannot sell. We may suspend or ban accounts
            that violate these terms, misuse the platform, or behave
            fraudulently.
          </p>
        </section>
        <section>
          <h2 className="text-fluid-h2 font-bold">3. Listings and Moderation</h2>
          <p className="mt-2 leading-relaxed text-muted-foreground">
            All listings are reviewed by administrators before they appear
            publicly. We may reject, feature, or remove listings that are
            inaccurate, prohibited, or inappropriate. Prices are set by sellers
            in BDT. Listings for illegal, unsafe, or prohibited items are not
            allowed.
          </p>
        </section>
        <section>
          <h2 className="text-fluid-h2 font-bold">4. Payments and Orders</h2>
          <p className="mt-2 leading-relaxed text-muted-foreground">
            Payments are processed securely through our payment provider and
            verified on the server before an order is marked paid. Never trust
            payment claims made only in chat. Sellers are responsible for
            shipping or delivering items as described. Buyers should mark
            orders as delivered only after receiving them.
          </p>
        </section>
        <section>
          <h2 className="text-fluid-h2 font-bold">5. Reviews and Conduct</h2>
          <p className="mt-2 leading-relaxed text-muted-foreground">
            Reviews may only be left for delivered orders, once per order.
            Abusive language, harassment, threats, and sexual content directed
            at other members are prohibited and may be moderated.
          </p>
        </section>
        <section>
          <h2 className="text-fluid-h2 font-bold">6. Liability</h2>
          <p className="mt-2 leading-relaxed text-muted-foreground">
            Ponno-Bazar.com is a marketplace facilitator. To the extent
            permitted by law, we are not liable for disputes between buyers and
            sellers arising from transactions arranged through the platform,
            though we work to keep the community safe and moderated.
          </p>
        </section>
      </div>
    </div>
  );
}
