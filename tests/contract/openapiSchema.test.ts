import fs from "node:fs";
import path from "node:path";
import OpenAPISchemaValidator from "openapi-schema-validator";
import { describe, expect, it } from "vitest";

describe("OpenAPI 3.1 contract", () => {
  it("is structurally valid under an independent OpenAPI validator", () => {
    const document = JSON.parse(
      fs.readFileSync(path.resolve(process.cwd(), "docs/contracts/openapi.json"), "utf8"),
    ) as Record<string, unknown>;
    expect(document.openapi).toBe("3.1.0");

    // openapi-schema-validator currently validates the OpenAPI 3.0 meta-schema.
    // Project 3.1 const keywords to their 3.0 enum equivalent so the external
    // validator still checks paths, references, operations, and schemas.
    const compatibilityDocument = JSON.parse(JSON.stringify(document)) as Record<string, unknown>;
    compatibilityDocument.openapi = "3.0.3";
    const projectConst = (value: unknown): unknown => {
      if (Array.isArray(value)) return value.map(projectConst);
      if (!value || typeof value !== "object") return value;
      const record = value as Record<string, unknown>;
      const projected = Object.fromEntries(
        Object.entries(record)
          .filter(([key]) => key !== "const")
          .map(([key, child]) => [key, projectConst(child)]),
      ) as Record<string, unknown>;
      if ("const" in record) projected.enum = [record.const];
      return projected;
    };
    const validator = new OpenAPISchemaValidator({ version: 3 });
    const result = validator.validate(projectConst(compatibilityDocument) as never);
    expect(result.errors).toEqual([]);
  });
});
