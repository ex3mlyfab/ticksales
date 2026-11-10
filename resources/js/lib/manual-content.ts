/**
 * The tenant-facing user manual content.
 *
 * This file holds the single source of truth for the manual shown at
 * `/manual`. It is deliberately plain data so the page component stays
 * simple and the content can be extended without touching the renderer.
 *
 * Blocks:
 * - `paragraph`: a body paragraph.
 * - `steps`: an ordered, numbered list of instructions.
 * - `list`: a bulleted list of facts or tips.
 * - `table`: a small comparison table (headers + rows).
 * - `callout`: a highlighted note (info | warning).
 */

export type ManualBlock =
    | { kind: 'paragraph'; text: string }
    | { kind: 'steps'; items: string[] }
    | { kind: 'list'; items: string[] }
    | { kind: 'table'; headers: string[]; rows: string[][] }
    | { kind: 'callout'; tone: 'info' | 'warning'; text: string };

export type ManualSection = {
    id: string;
    title: string;
    summary: string;
    blocks: ManualBlock[];
};

export const manualSections: ManualSection[] = [
    {
        id: 'getting-started',
        title: 'Getting started',
        summary:
            'Signing in, choosing your business (workspace), and setting up the essentials before your first sale.',
        blocks: [
            {
                kind: 'paragraph',
                text: 'Sokora is a point-of-sale and inventory platform built for retail, food and distribution businesses. Every business that uses it is a tenant: a workspace that keeps its own products, stock, customers, sales and reports completely separate from every other business on the platform.',
            },
            {
                kind: 'steps',
                items: [
                    'Register at the sign-up page with your name, email address and a password. You can also log in with a passkey or an authenticator app (two-factor authentication) once enabled.',
                    'Verify your email address using the link we send you.',
                    'Log in. Your personal dashboard opens. If you belong to more than one business, use the business switcher in the sidebar to choose the workspace you want to work in.',
                    'Confirm your business name, currency and timezone are correct — these are set when the workspace is created and shape every price and date shown across the app.',
                ],
            },
            {
                kind: 'callout',
                tone: 'info',
                text: 'A single account can belong to several businesses. Use the switcher to move between them; each business has its own data and its own set of permissions for you.',
            },
            {
                kind: 'paragraph',
                text: 'Before you ring up your first sale, complete the short setup checklist below. Each item has its own section later in this manual.',
            },
            {
                kind: 'list',
                items: [
                    'Create your branches — your shop locations, even if you only have one.',
                    'Set up payment methods (cash, card, transfer and so on).',
                    'Add your product categories, brands and units.',
                    'Add your tax rates.',
                    'Add your products, with cost and selling prices.',
                    'Create a register (the till or terminal you will sell from).',
                    'Open a register session the moment you are ready to take a payment.',
                ],
            },
        ],
    },
    {
        id: 'roles-permissions',
        title: 'Team and permissions',
        summary:
            'The roles you can assign to staff and which menus each role can see.',
        blocks: [
            {
                kind: 'paragraph',
                text: 'Every menu item in the sidebar is controlled by a permission. Your business has a set of roles, and each person you invite is assigned one. That is how a cashier sees only the screens they need, while an owner sees everything.',
            },
            {
                kind: 'table',
                headers: ['Role', 'What they can do'],
                rows: [
                    [
                        'Owner',
                        'Everything: products, stock, purchasing, sales, returns, reports, settings, staff and roles.',
                    ],
                    [
                        'Manager',
                        'Nearly everything, except deleting roles and removing staff.',
                    ],
                    [
                        'Cashier',
                        'Dashboard, sales and POS, viewing customers, viewing registers and settings.',
                    ],
                    [
                        'Inventory manager',
                        'Products, stock, adjustments, transfers, suppliers and reports.',
                    ],
                    [
                        'Accountant',
                        'Sales, purchases, expenses and reports, plus viewing settings.',
                    ],
                ],
            },
            {
                kind: 'callout',
                tone: 'warning',
                text: 'Roles are fixed sets of permissions. If a staff member needs to do something their role does not allow, the business owner must assign them a broader role.',
            },
        ],
    },
    {
        id: 'dashboard',
        title: 'Dashboard',
        summary:
            'The daily overview: today’s sales, items sold, average ticket and low-stock alerts.',
        blocks: [
            {
                kind: 'paragraph',
                text: 'The dashboard is the first screen you land on. It answers three questions every owner asks: how much have I sold today, what is selling, and what am I about to run out of.',
            },
            {
                kind: 'list',
                items: [
                    'Total sales today — the value of all sales recorded today in the selected branch.',
                    'Orders today — the number of sales made today.',
                    'Items sold today — the total quantity of items in those sales.',
                    'Average ticket — total sales today divided by orders today.',
                    'Inventory alerts — the number of products at or below their alert quantity.',
                    'Top products — the five best-selling products by quantity, with the revenue they generated.',
                    'Low stock — a short list of products that have hit their alert threshold, so you can reorder.',
                ],
            },
            {
                kind: 'paragraph',
                text: 'The dashboard follows the branch you are currently scoped to. Use the branch filter where it appears to look at a single location, or leave it on the main branch to see the whole business.',
            },
        ],
    },
    {
        id: 'point-of-sale',
        title: 'Point of sale',
        summary:
            'Taking a payment at the counter: opening a register, building the cart, and completing the sale.',
        blocks: [
            {
                kind: 'paragraph',
                text: 'The point of sale is where you ring up a customer. It is split into two panels: products on the left, and the running cart on the right.',
            },
            {
                kind: 'callout',
                tone: 'warning',
                text: 'You must open a register session before you can sell. If you have not, the checkout button stays disabled and the screen tells you: “Open a register to enable checkout.”',
            },
            {
                kind: 'steps',
                items: [
                    'In the register banner, choose the register you are using from the “Select register” list.',
                    'Enter an opening balance — the cash you start the shift with. It can be zero, but entering the actual float makes your end-of-shift variance accurate.',
                    'Click “Open Register”. A session opens for that register and stays open until someone closes it.',
                    'Find the product by typing part of its name or SKU into “Search by name or SKU...”, then click the product tile to add it to the cart.',
                    'Adjust the quantity with the − and + buttons, or type it directly. The quantity is capped at the stock available in the open register’s branch.',
                    'Set a tax rate per line if the product has one, using the tax selector on the line.',
                    'Optionally enter a single sale-level discount in the Discount box.',
                    'Choose the customer, or leave it on “Walk-in” for an anonymous sale.',
                    'Choose a payment method, then confirm the amount tendered. The change is calculated for you.',
                    'Click “Complete Sale”. The sale is recorded, stock is deducted, and the receipt appears on screen.',
                ],
            },
            {
                kind: 'list',
                items: [
                    'The payment method list is drawn from the payment methods you have configured; inactive methods do not appear here.',
                    'Only one payment is taken per sale. If a customer pays part cash and part card, record the sale under one method and use a second method for another sale, or contact your manager.',
                    'The total is subtotal minus discount plus tax. Each line’s tax is added on top of its price.',
                    'You can reprint any receipt later from the Sales records screen.',
                ],
            },
            {
                kind: 'paragraph',
                text: 'If the connection drops while you are working, the sale is queued on the device and synced automatically when you are back online. Queued sales older than 48 hours are discarded, so reconnect promptly.',
            },
        ],
    },
    {
        id: 'registers-cash',
        title: 'Registers and cash',
        summary:
            'Setting up tills, opening and closing shifts, and how the cash drawer is counted.',
        blocks: [
            {
                kind: 'paragraph',
                text: 'A register is a till or terminal tied to a branch. A register session is one shift on that register: it opens with a float and closes with a counted balance.',
            },
            {
                kind: 'steps',
                items: [
                    'Create registers under Registers. Give each a name and choose its branch.',
                    'Open a session when the shift starts, entering the opening balance.',
                    'Sell through the point of sale. Cash sales and the change you give back are tracked against the session.',
                    'Close the session at the end of the shift from the Register sessions screen, entering the actual cash you counted in the drawer.',
                ],
            },
            {
                kind: 'list',
                items: [
                    'Expected balance — what should be in the drawer: the opening balance, plus cash received, minus change given.',
                    'Actual balance — what you actually counted.',
                    'Variance — the difference between the two. A zero variance means the drawer is perfectly balanced.',
                ],
            },
            {
                kind: 'callout',
                tone: 'info',
                text: 'Only cash payments affect the drawer. Card and transfer payments never appear in the cash count, and the variance is calculated from cash movements alone.',
            },
            {
                kind: 'callout',
                tone: 'warning',
                text: 'Only one session can be open on a register at a time. If you try to open a second one you will be told: “A session is already open for this register.”',
            },
        ],
    },
    {
        id: 'sales-records',
        title: 'Sales records',
        summary:
            'Finding any sale, reading its details, and reprinting its receipt.',
        blocks: [
            {
                kind: 'paragraph',
                text: 'Every sale you make is stored under Sales records. This is where you review the day, answer a customer’s question, or reprint a receipt.',
            },
            {
                kind: 'list',
                items: [
                    'Search by reference, customer or cashier.',
                    'Filter by status, branch, customer, cashier, payment method, or a date range.',
                    'Sort the list by reference, date, status or total.',
                    'Open any sale to see its full detail: the items, quantities, taxes, the payments taken, and who served the customer.',
                    'Reprint the receipt from the list or from the detail screen.',
                ],
            },
            {
                kind: 'table',
                headers: ['Status', 'Meaning'],
                rows: [
                    ['Completed', 'The sale is fully recorded and paid.'],
                    [
                        'Partially refunded',
                        'Some, but not all, of the sale’s items have been returned.',
                    ],
                    [
                        'Refunded',
                        'Every item on the sale has been returned.',
                    ],
                ],
            },
            {
                kind: 'paragraph',
                text: 'A sale can show a status of pending when it is created through the integration API, but sales made at the point of sale are always recorded as completed.',
            },
        ],
    },
    {
        id: 'sale-returns',
        title: 'Sale returns',
        summary:
            'Refunding a customer and returning the items to stock.',
        blocks: [
            {
                kind: 'paragraph',
                text: 'A sale return refunds a customer and puts the returned items back into stock. Returns are always linked to an existing sale.',
            },
            {
                kind: 'steps',
                items: [
                    'Open Sale returns and click “New Return”.',
                    'Choose the sale to return from the list. Only recent sales that are not fully refunded appear.',
                    'Select the refund method, if you want to record how the customer was refunded.',
                    'Enter a reason — for example, “Customer changed their mind”.',
                    'Set the return quantity for each item. The maximum is how many of that item were sold and not already returned.',
                    'Review the refund amount, then click “Process Refund”.',
                ],
            },
            {
                kind: 'list',
                items: [
                    'The returned items are added back to stock in the branch the sale was made from.',
                    'The sale’s status changes to Partially refunded or Refunded automatically, depending on how much was returned.',
                    'The return itself is recorded as completed and carries its own reference number.',
                ],
            },
            {
                kind: 'callout',
                tone: 'info',
                text: 'Refunds adjust stock and record the refund method, but they do not automatically deduct cash from the register drawer. Handle the cash refund as part of your own end-of-day reconciliation.',
            },
        ],
    },
    {
        id: 'catalog',
        title: 'Catalog',
        summary:
            'Products, categories, brands, units, tax rates and discounts — the master list you sell from.',
        blocks: [
            {
                kind: 'paragraph',
                text: 'The catalog is the heart of your business on Sokora. Everything you sell is a product, and products are organised into categories, brands and units.',
            },
            {
                kind: 'steps',
                items: [
                    'Create your categories under Categories — set a name, an optional parent category for a simple two-level hierarchy, and a sort order.',
                    'Create your brands under Brands, and your units under Units (for example Kilogram or Piece).',
                    'Create your tax rates under Tax rates, if you charge tax.',
                    'Create your discounts under Discounts, if you run promotions.',
                    'Add your products under Products. Give each a name, a category, an optional brand and unit, a tax rate, a SKU or barcode, a description, a cost price and a selling price.',
                    'Set an alert quantity so you are warned when stock gets low.',
                    'Tick “Track inventory” if the product’s stock level should be counted, and “Publish in online store” if it should appear on your public storefront.',
                    'Click “Create Product”.',
                ],
            },
            {
                kind: 'list',
                items: [
                    'A product can carry a variant flag, but variants are managed through the integration API rather than the product form.',
                    'SKU and barcode must be unique within your business.',
                    'Products are soft-deleted: deleting removes them from view but keeps the history intact.',
                ],
            },
            {
                kind: 'paragraph',
                text: 'Tax rates can be marked as inclusive — the price already includes the tax. The online storefront honours this; the point of sale adds tax on top of the price, so confirm which behaviour matches your pricing before you rely on it.',
            },
            {
                kind: 'paragraph',
                text: 'Discounts you create here are the rules you advertise, but they are not applied automatically. To give a customer a discount, enter it in the Discount box at the point of sale.',
            },
        ],
    },
    {
        id: 'inventory',
        title: 'Inventory',
        summary:
            'Stock levels per branch, adjustments, transfers and the stock ledger.',
        blocks: [
            {
                kind: 'paragraph',
                text: 'Stock is tracked per branch, per product. The Stock screen shows the quantity on hand for each product in each branch; opening a product shows the breakdown by branch.',
            },
            {
                kind: 'list',
                items: [
                    'Every stock movement is logged in the inventory ledger — sales, purchases, returns, adjustments and transfers all leave a trace.',
                    'A product at or below its alert quantity shows up in the dashboard’s inventory alerts and in the inventory report.',
                    'The inventory report values stock using cost price, so you can see what your shelves are worth.',
                ],
            },
            {
                kind: 'paragraph',
                text: 'Adjustments fix a count that does not match reality — damaged goods, a correction, or a spill. Create an adjustment, choose the branch, and use a negative quantity to remove stock or a positive one to add it. Adjustments start as drafts and take effect when you post them.',
            },
            {
                kind: 'paragraph',
                text: 'Transfers move stock between two branches. Create a transfer, choose the from and to branches, and post it. The source branch loses the stock and the destination branch gains it, in one atomic move.',
            },
            {
                kind: 'callout',
                tone: 'warning',
                text: 'When you post an adjustment or transfer, Sokora checks there is enough stock to move. If there is not — for example because online orders have reserved some — the post is rejected and the record stays a draft.',
            },
        ],
    },
    {
        id: 'customers',
        title: 'Customers',
        summary:
            'Building your customer list and organising customers into groups.',
        blocks: [
            {
                kind: 'paragraph',
                text: 'Customers are the people and businesses you sell to. Keeping a customer list makes repeat service faster and gives you a record of who buys what.',
            },
            {
                kind: 'steps',
                items: [
                    'Create customer groups first if you want to organise customers — for example VIP, Wholesale or Retail.',
                    'Create a customer with a name, email, phone, address, a credit limit and, optionally, loyalty points.',
                    'Assign the customer to a group.',
                    'Select the customer in the point of sale instead of leaving it on “Walk-in”.',
                ],
            },
            {
                kind: 'callout',
                tone: 'info',
                text: 'Customer group discount rates and customer credit limits are stored for reference and reporting; they are not automatically applied or enforced at the point of sale. Enter any discount manually in the POS Discount box.',
            },
        ],
    },
    {
        id: 'purchasing',
        title: 'Purchasing',
        summary:
            'Suppliers, receiving purchases, purchase orders and returning goods to a supplier.',
        blocks: [
            {
                kind: 'paragraph',
                text: 'Purchasing is how stock arrives. You record a supplier, then either receive stock directly or work from a purchase order.',
            },
            {
                kind: 'steps',
                items: [
                    'Create your suppliers under Suppliers, with contact details and a tax number.',
                    'To receive goods you already bought, create a Purchase: choose the branch and supplier, set the purchase date, add each product with its quantity and unit cost, and click “Receive Purchase”.',
                    'Stock is added to the branch immediately, and the purchase is recorded as completed with its own reference number.',
                ],
            },
            {
                kind: 'list',
                items: [
                    'Purchase orders let you record an order before it arrives, then receive it when the goods land.',
                    'A purchase order is created as a draft and can be edited or deleted freely until you receive it.',
                    'Receiving a purchase order turns it into a purchase, adds the stock, and marks the order as posted.',
                    'Purchase returns send goods back to a supplier and remove them from stock. Start a return as a draft, then post it.',
                ],
            },
            {
                kind: 'callout',
                tone: 'warning',
                text: 'Purchase returns do not check whether there is enough stock before removing it, so be careful not to return more than you hold.',
            },
        ],
    },
    {
        id: 'expenses',
        title: 'Expenses',
        summary:
            'Recording operating costs and organising them by category.',
        blocks: [
            {
                kind: 'paragraph',
                text: 'Expenses are the costs of running the business — rent, utilities, transport, and anything else that is not a purchase of stock.',
            },
            {
                kind: 'steps',
                items: [
                    'Create expense categories so similar costs are grouped — for example Rent, Utilities or Salaries.',
                    'Create an expense with a description, the amount, the date, an optional category and an optional payment method.',
                    'The expense appears in the Expenses report and flows into your profit and loss.',
                ],
            },
            {
                kind: 'callout',
                tone: 'info',
                text: 'Expenses are recorded as incurred on their date — there is no paid or pending status, and no recurring-expense option.',
            },
        ],
    },
    {
        id: 'online-storefront',
        title: 'Online storefront',
        summary:
            'Publishing your products to the public and taking orders on the web.',
        blocks: [
            {
                kind: 'paragraph',
                text: 'Every tenant can publish an online store. Customers browse your products, add them to a cart, and check out with pickup or local delivery.',
            },
            {
                kind: 'steps',
                items: [
                    'Open Settings → Tenant settings and tick “Storefront is enabled”.',
                    'Add a public description, public email and phone, and your store policy — these appear on your store page.',
                    'Tick the fulfillment methods you offer: Pickup and Local delivery.',
                    'Set a local delivery fee per branch if you offer delivery.',
                    'Choose how customers can pay: cash at handoff, bank transfer (with your instructions), or Paystack if you have enabled it and added your secret key.',
                    'Tick “Publish in online store” on each product you want to show publicly.',
                ],
            },
            {
                kind: 'list',
                items: [
                    'Your store has its own public address — the link shown on the Marketplace. Share it with customers.',
                    'Only active, published products with a description and a price appear in your store.',
                    'Bank transfer instructions are shown to customers who pick that option, so keep them accurate and never include passwords or API credentials.',
                    'Storefront analytics is off by default. If you turn it on, Sokora records anonymous browsing events for your reports and deletes them after 90 days.',
                ],
            },
            {
                kind: 'callout',
                tone: 'warning',
                text: 'A store needs at least one active main branch to accept orders. If you disable the storefront or the store has no main branch, checkout is closed to customers.',
            },
        ],
    },
    {
        id: 'online-orders',
        title: 'Online orders',
        summary:
            'Fulfilling orders customers place on your storefront.',
        blocks: [
            {
                kind: 'paragraph',
                text: 'Online orders arrive under the Online orders screen. Work through them in order: accept, prepare, record payment, then complete.',
            },
            {
                kind: 'table',
                headers: ['Status', 'What happens'],
                rows: [
                    [
                        'Pending',
                        'The customer placed the order and is waiting for you to accept it.',
                    ],
                    [
                        'Accepted',
                        'You have accepted the order and are preparing it.',
                    ],
                    [
                        'Ready',
                        'The order is ready for handoff or delivery.',
                    ],
                    [
                        'Completed',
                        'The order is finished and fulfilled.',
                    ],
                    [
                        'Cancelled',
                        'The order was cancelled — any reserved stock is released.',
                    ],
                ],
            },
            {
                kind: 'list',
                items: [
                    'Each order shows the customer, their phone, the items and quantities, the fulfillment method, and the payment method.',
                    'An order is paid or unpaid. Cash and bank-transfer orders are unpaid until you record the payment; Paystack orders are marked paid automatically when the gateway confirms.',
                    'For a bank-transfer order you enter the customer’s transfer reference before confirming payment.',
                    'Delivery orders can be given a carrier and tracking number, which the customer can see on their tracking page.',
                ],
            },
            {
                kind: 'paragraph',
                text: 'Orders can be moved between branches when the destination branch has enough unreserved stock. This is useful when one branch is out of stock and another is not.',
            },
            {
                kind: 'callout',
                tone: 'warning',
                text: 'Cancelling a paid order requires you to confirm the refund has been handled outside Sokora. Completed orders cannot be cancelled here — use the sale-return process instead.',
            },
            {
                kind: 'paragraph',
                text: 'To comply with privacy rules, you can erase a customer’s personal data from a finished order. Sokora also does this automatically for orders older than the retention period (365 days by default).',
            },
        ],
    },
    {
        id: 'reports',
        title: 'Reports',
        summary:
            'The seven reports that show how the business is performing.',
        blocks: [
            {
                kind: 'paragraph',
                text: 'Reports answer the questions that matter after the day’s selling is done. All reports filter by date range and branch where relevant, and none export to a file — use the screen and your browser’s print function if you need a copy.',
            },
            {
                kind: 'table',
                headers: ['Report', 'What it shows'],
                rows: [
                    [
                        'Sales report',
                        'Total sales, orders, items sold and average ticket for a date range, with a daily breakdown, payment-method totals and top products.',
                    ],
                    [
                        'Inventory report',
                        'Current stock value at cost, low-stock items, and the stock level per product and branch.',
                    ],
                    [
                        'Register sessions',
                        'Cash drawer performance per shift — opening and closing balance and the variance.',
                    ],
                    [
                        'Expense report',
                        'Total operating expenses for a period, the expense list, and totals by category.',
                    ],
                    [
                        'Profit & loss',
                        'Revenue, sales returns, net revenue, cost of goods sold, gross profit, operating expenses and net profit.',
                    ],
                    [
                        'Balance sheet',
                        'A snapshot of assets, liabilities and equity as of a chosen date.',
                    ],
                    [
                        'Storefront analytics',
                        'Anonymous visitor funnel and product performance for your online store.',
                    ],
                ],
            },
            {
                kind: 'callout',
                tone: 'info',
                text: 'The inventory report values stock at cost price (what you paid), not selling price. Stock value is a cost figure.',
            },
        ],
    },
    {
        id: 'settings',
        title: 'Settings and branding',
        summary:
            'Your account, the appearance of the app, your business details and your storefront branding.',
        blocks: [
            {
                kind: 'paragraph',
                text: 'There are two kinds of settings: personal account settings (your profile, security and appearance) and business settings (tenant settings and branding).',
            },
            {
                kind: 'list',
                items: [
                    'Profile — your name and email, and the option to delete your account.',
                    'Security — your password, two-factor authentication and passkeys.',
                    'Appearance — light, dark or system theme, plus the accent you prefer.',
                    'Tenant settings — storefront controls, delivery fees and configuration.',
                    'Branding — your business name, logo and the accent colour used on your storefront and receipts.',
                ],
            },
            {
                kind: 'callout',
                tone: 'warning',
                text: 'The accent palette is curated by the platform. Choosing one tints your tenant-owned surfaces; the core app layout stays the same for every business.',
            },
        ],
    },
    {
        id: 'subscription',
        title: 'Subscription',
        summary:
            'Your plan, how it is renewed, and what happens if it lapses.',
        blocks: [
            {
                kind: 'paragraph',
                text: 'Every business runs on a plan. The platform team assigns or renews the plan and records payments; the subscription status is computed for you.',
            },
            {
                kind: 'list',
                items: [
                    'Basic — core point of sale for single-location businesses.',
                    'Pro — advanced features, reports and up to ten branches.',
                    'Enterprise — full platform with custom branding and priority support.',
                ],
            },
            {
                kind: 'paragraph',
                text: 'A business starts on a free trial. When the trial ends, the plan must be renewed by the platform team before it lapses. Subscription payments can be made online through Paystack, or recorded manually by the platform team once they have verified the funds were received.',
            },
            {
                kind: 'callout',
                tone: 'warning',
                text: 'Your subscription status is separate from whether your business is active. If the platform deactivates the business, your storefront stops accepting orders until it is reactivated.',
            },
        ],
    },
    {
        id: 'troubleshooting',
        title: 'Troubleshooting',
        summary:
            'Fixes for the common questions and blockers tenants run into.',
        blocks: [
            {
                kind: 'paragraph',
                text: 'A few situations come up often. If something is not covered here, contact the platform support team.',
            },
            {
                kind: 'table',
                headers: ['Symptom', 'What to do'],
                rows: [
                    [
                        '“Open a register to enable checkout.”',
                        'Open a register session from the register banner before selling.',
                    ],
                    [
                        '“A session is already open for this register.”',
                        'Close the existing session from Register sessions, or use a different register.',
                    ],
                    [
                        'A product will not appear at the point of sale.',
                        'Check it is active, and that you are looking in the right branch.',
                    ],
                    [
                        'An adjustment or transfer will not post.',
                        'There is not enough unreserved stock. Reduce the quantity or check online-order reservations.',
                    ],
                    [
                        'A storefront order shows unpaid for a bank transfer.',
                        'Confirm the payment and enter the customer’s transfer reference.',
                    ],
                    [
                        'Your online store is not visible.',
                        'Enable the storefront in Tenant settings and publish at least one product.',
                    ],
                    [
                        'The cash drawer is out by a few units.',
                        'Close the session with the counted balance and review the variance on the register-sessions report.',
                    ],
                ],
            },
        ],
    },
];
