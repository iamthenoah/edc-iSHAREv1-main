import { describe, expect, it } from "vitest";

import { parseCatalog } from "@/lib/catalog-normalizer";

describe("parseCatalog", () => {
  it("normalizes datasets and infers flow types", () => {
    const catalog = {
      "dcat:dataset": [
        {
          "@id": "membership-offer",
          "https://w3id.org/edc/v0.0.1/ns/name": "Membership Showcase",
          "odrl:hasPolicy": {
            "@id": "membership-policy",
            assigner: "did:web:pa0.test",
            "odrl:permission": {
              "odrl:action": { "@id": "odrl:use" },
              "odrl:constraint": {
                "odrl:leftOperand": "dataspace_membership",
                "odrl:operator": { "@id": "odrl:eq" },
                "odrl:rightOperand": "active",
              },
            },
            target: "membership-offer",
          },
        },
        {
          "@id": "delegation-offer",
          "https://w3id.org/edc/v0.0.1/ns/name": "Delegation Showcase",
          "odrl:hasPolicy": {
            "@id": "delegation-policy",
            assigner: "did:web:pa0.test",
            "odrl:permission": {
              "odrl:action": { "@id": "odrl:use" },
              "odrl:constraint": {
                "odrl:leftOperand": "authorization_delegation",
                "odrl:operator": { "@id": "odrl:eq" },
                "odrl:rightOperand": "offerID:1234",
              },
            },
            target: "delegation-offer",
          },
        },
      ],
    };

    const offers = parseCatalog(catalog);
    expect(offers).toHaveLength(2);

    const membership = offers.find((offer) => offer.datasetId === "membership-offer");
    const delegation = offers.find((offer) => offer.datasetId === "delegation-offer");

    expect(membership?.flowType).toBe("membership");
    expect(delegation?.flowType).toBe("delegation");

    expect(membership?.policies[0]?.constraints[0]).toMatchObject({
      leftOperand: "dataspace_membership",
      rightOperand: "active",
    });
    expect(delegation?.policies[0]?.constraints[0]).toMatchObject({
      leftOperand: "authorization_delegation",
      rightOperand: "offerID:1234",
    });
  });

  it("returns an empty constraint list when policies do not specify constraints", () => {
    const catalog = {
      "dcat:dataset": {
        "@id": "general-offer",
        "odrl:hasPolicy": {
          "@id": "policy-no-constraint",
          "odrl:permission": {
            "odrl:action": { "@id": "odrl:use" },
          },
        },
      },
    };

    const offers = parseCatalog(catalog);
    expect(offers).toHaveLength(1);
    expect(offers[0]?.flowType).toBe("general");
    expect(offers[0]?.policies[0]?.constraints).toHaveLength(0);
  });
});

