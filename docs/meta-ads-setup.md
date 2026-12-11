# Meta Ads tracking in the platform portal

The Marketing & Ads page has two independent sources:

- **Lead form contacts:** import a CSV from Meta Business Suite Leads Center, or use **Sync Meta leads** when API credentials are configured. Matching checks owner email first, then a unique 10-digit phone. An account created before a lead is shown as **Existing account**.
- **Website attribution:** a visitor who accepts optional analytics can be counted after arriving with `fbclid`, or a Meta/Facebook/Instagram UTM source and a paid medium (`paid`, `paid_social`, `cpc`, `ads`, or `lead_ad`). This is first-touch attribution for that browser for 30 days. An account created after that touch is counted as an attributed signup. A `fbclid` alone does not prove the click was from a paid ad, so the page labels these as Meta-tagged visitors.

Lead-form ads can generate leads without sending people to the website. In that case the Leads Center count can rise while the website visitor count stays at zero. The dashboard does not measure Android installs or app opens.

## Start with CSV

Export leads from Meta Business Suite Leads Center and import the CSV on `/platform/marketing`. A Meta lead ID is used to ignore duplicates on repeated imports. The imported leads and manually entered spend are stored in Supabase and shared across platform admins. Enter actual ad spend; the demo preview's ₹300 is illustrative only.

## Enable on-demand Meta sync later

Set these **server-only** Vercel environment variables and redeploy:

```text
META_LEAD_FORM_IDS=your_numeric_form_id
META_PAGE_ACCESS_TOKEN=your_page_access_token
META_GRAPH_API_VERSION=v27.0
```

For multiple forms, separate form IDs with commas. Do not add the access token to a `NEXT_PUBLIC_` variable. The Page token must have access to those forms and `leads_retrieval` permission. Meta may also require App Review and business verification. The sync button fetches leads on demand; it does not run automatically. See [Meta's lead retrieval documentation](https://developers.facebook.com/docs/marketing-api/guides/lead-ads/retrieving/) for current permission requirements.

For website destination ads, use tagged links such as:

```text
https://www.runmypg.in/signup?utm_source=meta&utm_medium=paid_social&utm_campaign=pg_owners_december
```

Apply `20261211090000_platform_activity.sql` before `20261211100000_marketing_attribution.sql`, then deploy the web app. Counts begin from deployment; no historic visitor events are reconstructed.
