import { GEO_FEATURES } from '@/content/geo';
import { FEATURE_GROUPS, PRICING_FAQS, pricingFeatures } from '@/content/pricing';

describe('pricing content', () => {
  it('lists every shipped feature exactly once, and nothing that is not shipped', () => {
    const listed = FEATURE_GROUPS.flatMap((g) => g.features);
    expect(new Set(listed).size).toBe(listed.length);
    expect([...listed].sort()).toEqual(GEO_FEATURES.map((f) => f.name).sort());
    expect(pricingFeatures()).toHaveLength(GEO_FEATURES.length);
  });

  it('never promises paid plans will stay free forever or names other products', () => {
    const text = JSON.stringify({ FEATURE_GROUPS, PRICING_FAQS });
    expect(text).not.toMatch(/forever|lifetime|trackmypg/i);
    expect(text).toContain('price and cancellation terms will be published');
  });
});
