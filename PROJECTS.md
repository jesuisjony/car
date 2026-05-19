# projects.md

# Company Organization & Project Management

**Last updated:** May 2026  
**Methodology:** GitHub Projects (single source of truth)  
**Approach:** One single Project for the entire company + Weekly Cycles

---

## Philosophy

- Everything in **one single GitHub Project** → Maximum visibility and simplicity.
- Work by **weeks of the year** (not quarters) for faster iteration.
- Keep it minimalistic and low-friction for a small team.

---

## Main GitHub Project

**Name:** `Car - Company Overview`

### Custom Fields

| Field Name | Type          | Values / Format                           | Description        |
| ---------- | ------------- | ----------------------------------------- | ------------------ |
| Department | Single Select | Engineering, Design, Marketing, Finance   | Main area          |
| Week       | Number        | 1 to 52                                   | Week of the year   |
| Priority   | Single Select | High, Medium, Low                         | Priority level     |
| Status     | Single Select | To Do, In Progress, Review, Done, Blocked | Current status     |
| Owner      | Person        | —                                         | Responsible person |
| Due Date   | Date          | —                                         | Deadline           |
| Effort     | Single Select | Small, Medium, Large                      | Estimated effort   |

---

## Departments

| Department      | Responsibility                                                                  |
| --------------- | ------------------------------------------------------------------------------- |
| **Engineering** | Mobile app, Backend, Chat, Auth, Maps, Navigation, Infrastructure, Integrations |
| **Design**      | UI/UX, Components, Brand identity, Visual assets, Prototypes                    |
| **Marketing**   | Landing page, Social media, Growth strategies, Content, SEO                     |
| **Finance**     | Payments, Payouts to drivers, Accounting, Taxes, Budget control, Escrow         |

---

## Views (Recommended)

1. **Company Overview** — Main table view (all items)
2. **This Week** — Items assigned to current week
3. **Next Week** — Items for next week
4. **Weekly Roadmap** — Timeline view grouped by Week
5. **Engineering** — Filtered by Department = Engineering
6. **Design** — Filtered by Department = Design
7. **Marketing** — Filtered by Department = Marketing
8. **Finance** — Filtered by Department = Finance
9. **Backlog** — Items without Week assigned
10. **Blocked** — Items with Status = Blocked

---

## Weekly Workflow

- **Monday (or Sunday)**: Weekly Planning (30-45 min)
  - Review last week
  - Move / assign new items to current week
- During the week: Update status and Owner
- **Friday**: Quick Review + carry over unfinished items
- Max **3-5 key items** per person per week

---

## Labels (Recommended)

- `bug`
- `feature`
- `improvement`
- `research`
- `design`
- `blocking`
- `high-impact`

---

## Best Practices

- All new ideas/tasks go first to **Inbox** or **Backlog**
- Break big initiatives into small, actionable issues
- Always assign an **Owner**
- Use **Week** field consistently
- Keep descriptions clear with acceptance criteria
- Link related Pull Requests, Figma files, or dLocal/payment receipts when relevant

---

**This document is the single source of truth** for how we organize and track all work in the company.
