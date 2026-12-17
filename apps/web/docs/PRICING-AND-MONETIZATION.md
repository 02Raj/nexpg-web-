# Pricing & monetization notes (RunMyPG)

> Research date: **17 Dec 2026**. RunMyPG abhi poori tarah **free** hai (site par "beta" nahi likhna).
> Ye doc tab kaam aayega jab paid plan launch karenge. Launch se pehle competitor prices dobara check karna — ye vendor websites ke public prices hain, verify nahi kiye.

---

## 1. Competitor prices (Dec 2026)

| App | Model | Price | Free plan |
|---|---|---|---|
| [TrackMyPG](https://trackmypg.com/) | Flat tiers | ₹699 / ₹999 / ₹1,499 per month (ek aur page par ₹299 / ₹599 / ₹999) | — |
| [My PG Manager](https://mypgmanager.com/pg-management-app) | Flat | ~₹159/month, unlimited properties | 1 PG free |
| [Homly](https://homly.live/best-pg-management-software) | Bed slabs | ₹199 (50 beds), ₹499 (120 beds), ₹999 (300 beds) per month | 25 beds free |
| [PGHandle](https://pghandle.in/) | Per PG | ₹199/PG (60 beds), ₹399/PG (200 beds) per month; WhatsApp/SMS extra | Free tier |
| [pgmanagementsoftware.com](https://pgmanagementsoftware.com/) | Flat | ₹999/month | — |
| [StayManager](https://www.staymanager.in/pg-mangement-software-india) | Per bed | ₹20/bed/month or ₹200/bed/year | — |
| [PG Nexon](https://pgnexon.com/) | Per **occupied** bed | ₹35 / ₹49 per bed per month (empty beds free) | — |
| [HamaraPG](https://www.hamarapg.com/index.php) | Per bed (yearly) | ₹15 / ₹20 / ₹40 per bed per month | 5 beds free |
| [Zapstel](https://zapstel.com/) | Per bed | ₹20/bed/month | — |
| [QuickStay](https://quickstayapp.com/) | Per bed (yearly) | from ₹18/bed/month | — |
| [GoPGMS](https://gopgms.com/) | Per bed | ₹9 monthly, ₹7 yearly per bed/month | — |
| [PG Owner & PG Tenant](https://pgownerpgtenant.com/) | Per bed | ₹15 monthly, ₹4 yearly per bed/month | — |

**Range:** flat ₹159–₹1,499/month · per bed ₹4–₹49/month.
Market sasta aur crowded hai — **price war mat ladna.**

Extra reference: [pgzone 2026 buyer's guide](https://pgzone.in/blog/best-pg-management-software-india.html).

---

## 2. Gap jo hum fill kar sakte hain

1. **Per-bed ka darr** — 80 beds × ₹20 = ₹1,600/month. Bade owners ko cap chahiye.
2. **Khaali bed ka paisa** — owner ko bura lagta hai jab bed se kamai nahi aur bill aata hai.
3. **Hidden charges** — kuch apps WhatsApp/SMS alag charge karte hain. Hamare WhatsApp reminders `wa.me` se jaate hain → owner ke liye free. Isko clearly bolna.
4. **Card / auto-renew ka darr** — Indian owner UPI prefer karta hai, card nahi.

---

## 3. Proposed pricing (validate karna baaki)

| Plan | Price |
|---|---|
| **Free** | 10 beds tak, hamesha free |
| **Paid** | **₹10 per occupied bed / month** (khaali bed free) |
| **Cap** | Ek property ka max **₹499/month** |
| **Yearly** | 2 months free, UPI se pay, GST invoice |
| **Founding owners** | Jo free period mein jude — **lifetime 50% off** |

Example pitch: 30 beds, 25 occupied → **₹250/month** = "ek bed ke ek din ke rent se kam".

Kyun ye: ₹10/bed market ke beech mein hai (₹4–₹49), ₹499 cap TrackMyPG (₹699+) se neeche, aur "sirf occupied bed" PG Nexon jaisa fair model hai — par cap ke saath.

---

## 4. Payment ko aasaan banana

- Pricing page par **bed calculator** ("kitne beds?" → turant price).
- **UPI first**, no card. Auto-renew nahi, ya clearly opt-in.
- Pay button tab dikhao jab owner ko value mil chuki ho (jaise pehla rent receipt bhej diya).
- "Apna data kabhi bhi export karo" — trust badhata hai. **Check karna:** ye feature abhi hai ya nahi; nahi hai to banana padega, tab tak claim mat karna.

---

## 4b. Minimum targets before charging

Admin portal → **Monetize goals** (`/platform/goals`) live progress dikhata hai. Numbers `src/lib/monetization-goals.ts` mein badlo.

| Target | Minimum | Kyun |
|---|---|---|
| Owners signed up | 100 | Bharosa aur awareness |
| Owners with a property | 40 | Setup aasaan hai, ye proof |
| Owners using it every week | 20 | Sabse zaroori: regular use hi pay hota hai |
| Tenants managed (≈ occupied beds) | 500 | ₹10/bed par revenue base |
| Owners who said "yes" to price | 5 | Price validation (admin page par haath se count) |

Saare green → paid plan plan karo (section 6 checklist).

## 5. Validation plan (price final karne se pehle)

- [ ] 5–10 **active** owners se poochho: "₹10 per bhara bed, ₹499 se zyada nahi — theek lagega?"
- [ ] Unka bed count aur occupied beds note karo → average bill kitna banega.
- [ ] 3–4 log "haan" bolein → ye price final. Warna adjust karo.
- [ ] Founding owners ki list freeze karo (signup date cut-off).

---

## 6. Launch checklist (jab paid karna ho)

**Business / legal**
- [ ] Razorpay account + KYC (approval mein din lagte hain — pehle shuru karo).
- [ ] GST / invoicing ke baare mein CA se baat.
- [ ] Site par promise hai: *paid plan se pehle price, billing period aur cancel ka tareeka publish karenge* — isko follow karo, aur existing users ko pehle email karo.

**Code / content jo update hoga**
- `apps/web/app/MarketingHome.tsx` — pricing section (₹0 card, badge, text).
- `apps/web/src/content/marketing.ts` — "Is it free?" FAQ.
- `apps/web/src/content/geo.ts` — `Pricing:` line (llms.txt / AI answers isi se bante hain).
- `apps/web/src/content/legal.ts` — terms + refund ("nothing to charge" sections).
- `apps/web/app/refund/page.tsx`, `apps/web/app/terms/page.tsx` — descriptions.
- `apps/web/src/content/help.ts`, `solutions.ts`, `cities.ts`, `blog*.ts` — "free / ₹0" lines.
- `apps/web/app/trackmypg-alternative/page.tsx` — comparison price row.
- `apps/web/src/lib/growth-agent-kb.ts` — AI agent ka pricing fact.
- `apps/web/src/lib/lead-contacts.ts` — follow-up message ("free to use").
- `apps/web/scripts/sarvam-draft-reply.mjs` — AI reply prompt.
- `submission-manifest.json` — `pricing_model`.
- Search tip: `grep -rniE "free to use|₹0|INR 0|no credit card"` se baaki jagah mil jayengi.

**Product**
- [ ] Billing screen (plan, beds, next due date, UPI pay).
- [ ] Occupied beds ka monthly count (bill ka base).
- [ ] Free limit cross hone par soft reminder, data kabhi lock nahi.
- [ ] Founding owner flag on `owner_profiles`.
