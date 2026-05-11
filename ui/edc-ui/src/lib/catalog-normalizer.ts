import { z } from "zod";

const idRefSchema = z.object({ "@id": z.string() }).passthrough();

const constraintSchema = z
  .object({
    "odrl:leftOperand": z.union([z.string(), idRefSchema]).optional(),
    "odrl:operator": z.union([idRefSchema, z.string()]).optional(),
    "odrl:rightOperand": z
      .union([z.string(), z.number(), z.boolean(), idRefSchema])
      .optional(),
    "odrl:and": z.array(z.any()).optional(),
    "odrl:or": z.array(z.any()).optional(),
  })
  .passthrough();

const permissionSchema = z
  .object({
    "odrl:action": z.object({ "@id": z.string() }).passthrough(),
    "odrl:constraint": z.union([constraintSchema, z.array(constraintSchema)]).optional(),
  })
  .passthrough();

const policySchema = z
  .object({
    "@id": z.string(),
    "@type": z.string().optional(),
    "assigner": z.string().optional(),
    "odrl:permission": z.union([permissionSchema, z.array(permissionSchema)]).optional(),
    "odrl:prohibition": z.any().optional(),
    "odrl:obligation": z.any().optional(),
    target: z.string().optional(),
    "odrl:target": z.string().optional(),
  })
  .passthrough();

const datasetSchema = z
  .object({
    "@id": z.string(),
    "odrl:hasPolicy": z.union([policySchema, z.array(policySchema)]).optional(),
  })
  .passthrough();

const catalogSchema = z
  .object({
    "dcat:dataset": z.union([datasetSchema, z.array(datasetSchema)]),
  })
  .passthrough();

export type CatalogSchema = z.infer<typeof catalogSchema>;
export type CatalogDataset = z.infer<typeof datasetSchema>;
export type CatalogPolicy = z.infer<typeof policySchema>;
export type CatalogConstraint = z.infer<typeof constraintSchema>;

/**
 * Phase of policy evaluation
 */
export type ConstraintPhase = "negotiation" | "transfer";

/**
 * Type of constraint for classification
 */
export type ConstraintType =
  | "participant_registry"   // iSHARE participant verification (membership)
  | "dataspace_agreement"    // iSHARE dataspace agreement/terms
  | "authorization_registry" // iSHARE delegation evidence
  | "participant_identity"   // Participant ID matching
  | "resource_access"        // Resource type/identifier
  | "action_permission"      // Allowed actions
  | "generic";               // Other constraints

/**
 * Typed operand with value and optional type
 */
export type TypedOperand = {
  value: string;
  type?: string; // e.g., "http://www.w3.org/2001/XMLSchema#string"
};

/**
 * Flow type for datasets
 * - pull: Consumer pulls data (standard EDC flow)
 * - membership: Legacy membership-based flow
 * - delegation: Legacy delegation-based flow
 * - general: Standard offer with basic constraints
 */
export type FlowType = "pull" | "membership" | "delegation" | "general";

export type NormalizedConstraint = {
  leftOperand: string;
  operator?: string;
  rightOperand?: string | number | boolean;
  typedOperand?: TypedOperand;
  phase: ConstraintPhase;
  type: ConstraintType;
};

export type NormalizedPolicy = {
  id: string;
  assigner?: string;
  target?: string;
  constraints: NormalizedConstraint[];
  raw: CatalogPolicy;
};

export type CatalogOffer = {
  datasetId: string;
  title: string;
  description?: string;
  policies: NormalizedPolicy[];
  rawDataset: CatalogDataset;
  flowType: FlowType;
  negotiationConstraintCount: number;
  transferConstraintCount: number;
  // iSHARE-specific asset properties
  resourceType?: string;
  resourceIdentifier?: string;
  entitledParty?: string;
};

export const CatalogSchemas = {
  catalog: catalogSchema,
  dataset: datasetSchema,
  policy: policySchema,
};

export function parseCatalog(json: unknown): CatalogOffer[] {
  const parsed = catalogSchema.parse(json);
  const datasets = toArray(parsed["dcat:dataset"]);
  
  // Each dataset may have multiple policies (from multiple contract definitions)
  // Create one offer per policy, not one offer per dataset
  const offers: CatalogOffer[] = [];
  
  for (const dataset of datasets) {
    const policiesRaw = toArray(dataset["odrl:hasPolicy"]).filter(Boolean) as CatalogPolicy[];
    
    // Create a separate offer for each policy
    for (const policy of policiesRaw) {
      offers.push(normalizeDatasetWithPolicy(dataset, policy));
    }
  }
  
  return offers;
}

/**
 * Extract typed operand with @value and @type
 */
function extractTypedOperand(operand: unknown): TypedOperand | undefined {
  if (!operand || typeof operand !== "object") {
    return undefined;
  }

  const obj = operand as { [key: string]: unknown };
  const value = obj["@value"];
  const type = obj["@type"];

  if (typeof value === "string") {
    return {
      value,
      type: typeof type === "string" ? type : undefined,
    };
  }

  return undefined;
}


/**
 * Normalize IRI (handle full vs prefixed forms)
 */
function normalizeIri(iri: string): string {
  // Convert common prefixes to full IRIs for consistent matching
  const prefixMap: Record<string, string> = {
    "ishare:": "https://w3id.org/iSHAREScheme/v2.0.1/policy#",
    "odrl:": "http://www.w3.org/ns/odrl/2/",
    "edc:": "https://w3id.org/edc/v0.0.1/ns/",
  };

  for (const [prefix, fullIri] of Object.entries(prefixMap)) {
    if (iri.startsWith(prefix)) {
      return iri.replace(prefix, fullIri);
    }
  }

  return iri;
}

/**
 * Classify constraint by phase and type based on leftOperand
 */
function classifyConstraint(leftOperand: string): {
  phase: ConstraintPhase;
  type: ConstraintType;
} {
  const normalized = normalizeIri(leftOperand.toLowerCase());

  // Negotiation phase constraints (checked before contract agreement)
  
  // ishare:hasDataspaceMembership
  if (
    normalized.includes("hasdataspacemembership") ||
    (normalized.includes("dataspace") && normalized.includes("membership"))
  ) {
    return { phase: "negotiation", type: "participant_registry" };
  }

  // ishare:hasRole
  if (
    normalized.includes("hasrole") ||
    (normalized.includes("has") && normalized.includes("role"))
  ) {
    return { phase: "negotiation", type: "participant_identity" };
  }

  // ishare:hasDataspaceAgreement
  if (
    normalized.includes("hasdataspaceagreement") ||
    (normalized.includes("dataspace") && normalized.includes("agreement"))
  ) {
    return { phase: "negotiation", type: "dataspace_agreement" };
  }

  // Legacy participant checks
  if (
    normalized.includes("participantregistry") ||
    normalized.includes("participant_registry") ||
    (normalized.includes("participant") && normalized.includes("registry"))
  ) {
    return { phase: "negotiation", type: "participant_registry" };
  }

  if (
    normalized.includes("participant") &&
    !normalized.includes("registry")
  ) {
    return { phase: "negotiation", type: "participant_identity" };
  }

  // Transfer phase constraints (checked during data transfer)
  
  // ishare:hasDelegationWithLicence
  if (
    normalized.includes("hasdelegationwithlicence") ||
    normalized.includes("hasdelegationwithlicense") ||
    (normalized.includes("delegation") && normalized.includes("licen"))
  ) {
    return { phase: "transfer", type: "resource_access" };
  }

  // ishare:hasDelegationFromRegistry
  if (
    normalized.includes("hasdelegationfromregistry") ||
    (normalized.includes("delegation") && normalized.includes("fromregistry"))
  ) {
    return { phase: "transfer", type: "authorization_registry" };
  }

  // Legacy authorization/delegation checks
  if (
    normalized.includes("authorizationregistry") ||
    normalized.includes("authorization_registry") ||
    (normalized.includes("authorization") && normalized.includes("registry"))
  ) {
    return { phase: "transfer", type: "authorization_registry" };
  }

  if (normalized.includes("resource")) {
    return { phase: "transfer", type: "resource_access" };
  }

  if (normalized.includes("action")) {
    return { phase: "transfer", type: "action_permission" };
  }

  // Default to negotiation phase, generic type
  return { phase: "negotiation", type: "generic" };
}

/**
 * Normalize a dataset with a single policy into an offer
 * In EDC, an offer = one policy for one dataset
 */
function normalizeDatasetWithPolicy(dataset: CatalogDataset, policy: CatalogPolicy): CatalogOffer {
  const normalizedPolicy = normalizePolicy(policy);
  const policies = [normalizedPolicy];
  
  // Count constraints by phase
  const allConstraints = normalizedPolicy.constraints;
  const negotiationConstraintCount = allConstraints.filter(
    (c) => c.phase === "negotiation"
  ).length;
  const transferConstraintCount = allConstraints.filter(
    (c) => c.phase === "transfer"
  ).length;

  // Determine flow type
  const flowType = determineFlowType(allConstraints);

  // Extract iSHARE properties
  const resourceType = extractProperty(dataset, "ishare:resourceType");
  const resourceIdentifier = extractProperty(dataset, "ishare:resourceIdentifier");
  const entitledParty = extractProperty(dataset, "ishare:entitledParty");

  return {
    datasetId: dataset["@id"],
    title: extractTitle(dataset),
    description: extractDescription(dataset),
    policies,
    rawDataset: dataset,
    flowType,
    negotiationConstraintCount,
    transferConstraintCount,
    resourceType,
    resourceIdentifier,
    entitledParty,
  };
}

/**
 * Determine flow type based on constraints
 */
function determineFlowType(constraints: NormalizedConstraint[]): FlowType {
  const constraintLabels = constraints.map((c) => c.leftOperand.toLowerCase());
  const phases = new Set(constraints.map((c) => c.phase));

  // Check for legacy flow types first
  if (constraintLabels.some((label) => label.includes("dataspace_membership"))) {
    return "membership";
  }
  if (constraintLabels.some((label) => label.includes("authorization_delegation"))) {
    return "delegation";
  }

  // Check for pull flow (transfer constraints present)
  if (phases.has("transfer")) {
    return "pull";
  }

  return "general";
}

function normalizePolicy(policy: CatalogPolicy): NormalizedPolicy {
  const permissions = toArray(policy["odrl:permission"]);
  const constraints = permissions
    .flatMap((permission) => extractConstraints(permission["odrl:constraint"]))
    .map((constraint) => normalizeConstraint(constraint))
    .filter((constraint): constraint is NormalizedConstraint => constraint !== null);

  return {
    id: policy["@id"],
    assigner: policy.assigner,
    target: policy.target ?? policy["odrl:target"],
    constraints,
    raw: policy,
  };
}

function normalizeConstraint(constraint: CatalogConstraint): NormalizedConstraint | null {
  const leftOperand = extractTerm(constraint["odrl:leftOperand"]);
  if (!leftOperand) {
    return null;
  }

  const operator = extractTerm(constraint["odrl:operator"]);
  const rightOperand = extractValue(constraint["odrl:rightOperand"]);
  
  // Extract typed operand if available
  const typedOperand = extractTypedOperand(constraint["odrl:rightOperand"]);
  
  // Classify constraint by phase and type
  const { phase, type } = classifyConstraint(leftOperand);

  return {
    leftOperand,
    operator,
    rightOperand,
    typedOperand,
    phase,
    type,
  };
}

function extractConstraints(
  value: CatalogConstraint | CatalogConstraint[] | undefined | null
): CatalogConstraint[] {
  const direct = toArray(value);
  const result: CatalogConstraint[] = [];

  for (const constraint of direct) {
    if (!constraint || typeof constraint !== "object") {
      continue;
    }

    const nestedAnd = (constraint as { [key: string]: unknown })["odrl:and"];
    const nestedOr = (constraint as { [key: string]: unknown })["odrl:or"];

    if (Array.isArray(nestedAnd) || Array.isArray(nestedOr)) {
      if (Array.isArray(nestedAnd)) {
        result.push(
          ...extractConstraints(nestedAnd as unknown as CatalogConstraint[])
        );
      }
      if (Array.isArray(nestedOr)) {
        result.push(
          ...extractConstraints(nestedOr as unknown as CatalogConstraint[])
        );
      }
      continue;
    }

    result.push(constraint);
  }

  return result;
}

function extractTerm(value: unknown): string | undefined {
  if (typeof value === "string") {
    return value;
  }
  if (value && typeof value === "object") {
    const candidate = (value as { [key: string]: unknown })["@id"];
    if (typeof candidate === "string") {
      return candidate;
    }
  }
  return undefined;
}

function extractValue(value: unknown): string | number | boolean | undefined {
  if (
    typeof value === "string" ||
    typeof value === "number" ||
    typeof value === "boolean"
  ) {
    return value;
  }
  return extractTerm(value);
}

function extractTitle(dataset: CatalogDataset): string {
  const possibleKeys = [
    "name",
    "https://w3id.org/edc/v0.0.1/ns/name",
    "dct:title",
    "dcat:datasetTitle",
    "title",
  ];

  for (const key of possibleKeys) {
    const value = dataset[key as keyof CatalogDataset];
    if (typeof value === "string") {
      return value;
    }
  }

  return dataset["@id"];
}

function extractDescription(dataset: CatalogDataset): string | undefined {
  const possibleKeys = [
    "https://w3id.org/edc/v0.0.1/ns/description",
    "dct:description",
    "description",
  ];

  for (const key of possibleKeys) {
    const value = dataset[key as keyof CatalogDataset];
    if (typeof value === "string") {
      return value;
    }
  }

  return undefined;
}

function extractProperty(dataset: CatalogDataset, propertyKey: string): string | undefined {
  // List of possible key variations to try
  const keysToTry = [
    propertyKey,                                    // e.g., "ishare:entitledParty"
    normalizeIri(propertyKey),                      // e.g., "https://w3id.org/ishare/v2/ns/entitledParty"
    propertyKey.replace(/^ishare:/, ''),            // e.g., "entitledParty"
    propertyKey.replace(/^ishare:/, 'ishare-'),     // e.g., "ishare-entitledParty"
  ];

  // Try direct access on dataset
  for (const key of keysToTry) {
    const directValue = dataset[key as keyof CatalogDataset];
    if (typeof directValue === "string") {
      return directValue;
    }
  }

  // Try properties object
  const properties = dataset["properties" as keyof CatalogDataset];
  if (properties && typeof properties === "object") {
    for (const key of keysToTry) {
      const propValue = (properties as Record<string, unknown>)[key];
      if (typeof propValue === "string") {
        return propValue;
      }
    }
  }

  // Try edc:properties object (EDC namespace)
  const edcProperties = dataset["edc:properties" as keyof CatalogDataset];
  if (edcProperties && typeof edcProperties === "object") {
    for (const key of keysToTry) {
      const propValue = (edcProperties as Record<string, unknown>)[key];
      if (typeof propValue === "string") {
        return propValue;
      }
    }
  }

  // Try https://w3id.org/edc/v0.0.1/ns/properties
  const edcNsProperties = dataset["https://w3id.org/edc/v0.0.1/ns/properties" as keyof CatalogDataset];
  if (edcNsProperties && typeof edcNsProperties === "object") {
    for (const key of keysToTry) {
      const propValue = (edcNsProperties as Record<string, unknown>)[key];
      if (typeof propValue === "string") {
        return propValue;
      }
    }
  }

  return undefined;
}

function toArray<T>(value: T | T[] | undefined | null): T[] {
  if (!value) {
    return [];
  }

  return Array.isArray(value) ? value : [value];
}

