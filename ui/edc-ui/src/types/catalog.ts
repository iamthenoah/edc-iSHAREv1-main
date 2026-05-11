import type { 
  CatalogOffer as CatalogOfferInternal, 
  NormalizedPolicy, 
  NormalizedConstraint,
  ConstraintPhase,
  ConstraintType,
  TypedOperand,
  FlowType
} from "@/lib/catalog-normalizer";

export type CatalogOffer = CatalogOfferInternal;
export type OfferPolicy = NormalizedPolicy;
export type PolicyConstraint = NormalizedConstraint;

// Re-export enhanced types
export type { ConstraintPhase, ConstraintType, TypedOperand, FlowType };

