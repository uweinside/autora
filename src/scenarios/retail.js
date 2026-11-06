export const RETAIL_WEEK = [
  {
    emails: [
      {
        sourceRef: 'RTL-MAIL-01',
        subject: 'Retail | Store readiness priorities',
        body: 'Our fictional retailer is coordinating the Central and West stores over the next seven days. Focus on everyday product availability, clear shelf labels, adequate staffing, and customer follow-up rather than a special promotion.\n\nAction: share stock and coverage exceptions before the operations review.\nOwner: Jordan Ellis, Store Manager. Deadline: Day 2, 10:00 UTC.\n\nSource: RTL-MAIL-01',
      },
      {
        sourceRef: 'RTL-MAIL-02',
        subject: 'Retail | Central store running low on two everyday products',
        body: 'Central has low stock of laundry detergent and paper towels. A replenishment delivery is expected on Day 3. West has spare stock, but no transfer has been requested yet.\n\nAction: verify quantities at both stores and confirm the incoming delivery.\nOwner: Priya Shah, Inventory Coordinator. Deadline: Day 2, 10:00 UTC.\n\nSource: RTL-MAIL-02',
      },
    ],
    meetings: [
      {
        sourceRef: 'RTL-MTG-01',
        subject: 'Retail | Store operations kickoff',
        body: 'Participants: Jordan Ellis, Priya Shah, Alex Morgan (Logistics Contact), Emma Brooks (Merchandising Lead), Noah Davis (Customer Service Supervisor).\n\nNotes: Central has low stock of two everyday products. Day 3 replenishment is expected but not confirmed. Store coverage and shelf readiness also need review.\nDecision: check stock before promising customer availability.\nAction: Priya and Alex report stock and delivery status by Day 2, 10:00 UTC.\n\nSource: RTL-MTG-01. Related: RTL-MAIL-01, RTL-MAIL-02.',
        startTime: '09:00', endTime: '09:30',
      },
    ],
  },
  {
    emails: [
      {
        sourceRef: 'RTL-MAIL-03',
        subject: 'Retail | Replenishment delayed until Day 5',
        body: 'The carrier moved Central replenishment from Day 3 to Day 5. Priya verified that West can transfer 24 detergent units and 18 paper towel packs while keeping its own minimum stock. The transfer is proposed, not dispatched.\n\nAction: approve the transfer and confirm transport for Day 3.\nOwner: Jordan Ellis with Alex Morgan. Deadline: Day 2, 16:00 UTC.\n\nSource: RTL-MAIL-03. Related: RTL-MAIL-02.',
      },
      {
        sourceRef: 'RTL-MAIL-04',
        subject: 'Retail | Day 3 stockroom coverage gap',
        body: 'Central has a two-hour stockroom coverage gap on Day 3, 10:00-12:00 UTC. That is also the proposed transfer receiving window. Customer-facing coverage is currently adequate.\n\nAction: ask for a voluntary shift adjustment and confirm receiving coverage before booking the transfer. No shift change has been agreed yet.\nOwner: Jordan Ellis. Deadline: Day 3, 09:00 UTC.\n\nSource: RTL-MAIL-04',
      },
    ],
    meetings: [],
  },
  {
    emails: [
      {
        sourceRef: 'RTL-MAIL-05',
        subject: 'Retail | Transfer approved and receiving coverage agreed',
        body: 'Jordan approved 24 detergent units and 18 paper towel packs from West. A team member agreed to a shift adjustment covering the stockroom gap. Alex booked transport for Day 3, 11:00 UTC. The stock has not arrived yet.\n\nAction: count the delivery and update both store records after receipt.\nOwner: Priya Shah. Deadline: Day 3, 15:00 UTC.\n\nSource: RTL-MAIL-05. Related: RTL-MAIL-03, RTL-MAIL-04.',
      },
      {
        sourceRef: 'RTL-MAIL-06',
        subject: 'Retail | Transfer received and shelves replenished',
        body: 'Central received all 24 detergent units and 18 paper towel packs. Priya updated both stock records; Emma confirmed shelf labels and shelf availability. West remains above its agreed minimum stock.\n\nAction: check Central sales and stock again on Day 4; the main delivery is still due Day 5.\nOwner: Priya Shah with Emma Brooks. Deadline: Day 4, 12:00 UTC.\n\nSource: RTL-MAIL-06. Related: RTL-MAIL-05.',
      },
    ],
    meetings: [
      {
        sourceRef: 'RTL-MTG-02',
        subject: 'Retail | Replenishment check-in',
        body: 'Participants: Priya Shah, Alex Morgan, Emma Brooks, Jordan Ellis.\n\nNotes: The transfer arrived in full and Central shelves have been replenished. Stockroom coverage was resolved through an agreed shift adjustment. Main replenishment is still due Day 5.\nDecision: monitor both products daily; do not assume the transfer will cover all demand.\nAction: Priya reports availability on Day 4 and Alex reconfirms the main delivery by Day 4, 15:00 UTC.\n\nSource: RTL-MTG-02. Related: RTL-MAIL-05, RTL-MAIL-06.',
        startTime: '16:00', endTime: '16:30',
      },
    ],
  },
  {
    emails: [
      {
        sourceRef: 'RTL-MAIL-07',
        subject: 'Retail | Stock remains available, customer updates need work',
        body: 'Both products remain available at Central after the transfer. Two customers reported being given different arrival estimates before the transfer arrived. No stock reservation was promised to either customer.\n\nAction: follow up with both customers and draft one consistent availability message for store teams.\nOwner: Noah Davis. Deadline: Day 5, 12:00 UTC.\n\nSource: RTL-MAIL-07. Related: RTL-MAIL-06.',
      },
      {
        sourceRef: 'RTL-MAIL-08',
        subject: 'Retail | Main delivery reconfirmed and coverage checked',
        body: 'Alex reconfirmed the main delivery for Day 5, 09:00-11:00 UTC. Jordan confirmed receiving and shop-floor coverage without reducing customer service staffing. This is a delivery estimate, not proof of receipt.\n\nAction: record actual receipt and resolve any quantity differences.\nOwner: Priya Shah. Deadline: Day 5, 14:00 UTC.\n\nSource: RTL-MAIL-08',
      },
    ],
    meetings: [
      {
        sourceRef: 'RTL-MTG-03',
        subject: 'Retail | Staffing and customer communication coordination',
        body: 'Participants: Jordan Ellis, Noah Davis, Emma Brooks, Priya Shah.\n\nNotes: Day 5 receiving coverage is agreed. Both products remain available. Two customers received inconsistent estimates and need follow-up.\nDecision: use confirmed stock status in customer messages, with estimated deliveries explicitly labelled as estimates.\nAction: Noah completes the two follow-ups and drafts standard wording by Day 5, 12:00 UTC.\n\nSource: RTL-MTG-03. Related: RTL-MAIL-07, RTL-MAIL-08.',
        startTime: '16:00', endTime: '16:30',
      },
    ],
  },
  {
    emails: [
      {
        sourceRef: 'RTL-MAIL-09',
        subject: 'Retail | Main delivery received in full',
        body: 'The Day 5 delivery arrived within its confirmed window. Priya reconciled the received quantities against the order with no differences. Both everyday products are now at normal stock levels at Central; West remains above its minimum.\n\nDecision: close the immediate replenishment issue.\nAction: Emma checks shelf labels against the received range by Day 6, 12:00 UTC.\n\nSource: RTL-MAIL-09. Related: RTL-MAIL-08.',
      },
      {
        sourceRef: 'RTL-MAIL-10',
        subject: 'Retail | Customer follow-ups complete, wording ready for review',
        body: 'Noah contacted both customers and confirmed current availability. The follow-ups are closed. A standard message now separates stock on hand from estimated deliveries, but it still needs manager approval before publication.\n\nAction: review the wording and publish it if approved.\nOwner: Jordan Ellis. Deadline: Day 7, 12:00 UTC.\n\nSource: RTL-MAIL-10. Related: RTL-MAIL-07.',
      },
    ],
    meetings: [],
  },
  {
    emails: [
      {
        sourceRef: 'RTL-MAIL-11',
        subject: 'Retail | Shelf checks complete and transfer lesson captured',
        body: 'Emma completed the shelf-label check with no corrections needed. The transfer kept both products available until replenishment arrived, but teams had to arrange transport and receiving coverage at short notice.\n\nAction: draft a simple store-transfer checklist covering minimum stock, approval, transport, and receiving coverage.\nOwner: Priya Shah. Deadline: Day 8, 12:00 UTC.\n\nSource: RTL-MAIL-11. Related: RTL-MAIL-05, RTL-MAIL-09.',
      },
    ],
    meetings: [],
  },
  {
    emails: [
      {
        sourceRef: 'RTL-MAIL-12',
        subject: 'Retail | Store operations summary and next steps',
        body: 'Summary: both products are at normal stock levels, the temporary transfer is reconciled, receiving coverage was provided, shelf checks passed, and both customer follow-ups are closed. Jordan approved and published the standard availability wording today.\n\nRemaining action: Priya drafts the store-transfer checklist by Day 8, 12:00 UTC. Jordan reviews it before the next stock planning cycle. The delivery shortage itself is closed.\n\nSource: RTL-MAIL-12. Related: RTL-MAIL-09, RTL-MAIL-10, RTL-MAIL-11.',
      },
    ],
    meetings: [
      {
        sourceRef: 'RTL-MTG-04',
        subject: 'Retail | Store performance and handover review',
        body: 'Participants: Jordan Ellis, Priya Shah, Alex Morgan, Emma Brooks, Noah Davis.\n\nNotes: Normal stock levels are restored, stock records match receipts, shelf checks passed, and customer follow-ups are closed. The approved availability wording is now published.\nDecision: close the replenishment issue and retain one process improvement.\nAction: Priya drafts the transfer checklist by Day 8, 12:00 UTC; Jordan reviews before the next planning cycle.\n\nSource: RTL-MTG-04. Related: RTL-MAIL-11, RTL-MAIL-12.',
        startTime: '15:00', endTime: '15:30',
      },
    ],
  },
];
