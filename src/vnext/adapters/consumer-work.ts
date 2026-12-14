import { randomUUID } from "node:crypto";
import { existsSync, mkdirSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import type { ExecutionCapabilities } from "../core/execution.js";
import { assertPortablePath, stableJson } from "../core/model.js";
import { consumeRelease } from "./consumer.js";
import {
  digest,
  jsonFile,
  ordinaryPath,
  regularBytes,
  withWriter,
  writeRecord,
} from "./consumer-files.js";
import { EnvironmentComposer } from "./environment.js";

interface Assignment {
  id: string;
  operation: string;
  actor: string;
  kind: "direct" | "delegated";
  status: "active" | "handed-off" | "completed";
  environment?: string;
  session?: string;
  handoff?: string;
}
interface Work {
  schemaVersion: 1;
  revision: number;
  release: ReturnType<typeof consumeRelease>;
  intent: string;
  parentActor: string;
  allowedEffects: string[];
  completedPrerequisites: string[];
  assignments: Assignment[];
  receipts: {
    assignment: string;
    outcome: "completed" | "failed";
    evidence: string[];
    evidenceDigests: Record<string, string>;
  }[];
}

/** External work ledger; native agents own execution and task managers own internal tasks. */
export class ConsumerWork {
  private readonly root: string;
  constructor(root: string) {
    this.root = ordinaryPath(root);
  }
  private path(): string {
    return join(this.root, ".wpm-work.json");
  }

  open(
    artifact: string,
    request: {
      operation?: string;
      group?: string;
      instance?: string;
      intent: string;
      parentActor: string;
      allowedEffects: string[];
      completedPrerequisites: string[];
    },
    dryRun = false,
  ): unknown {
    if (!request.intent.trim() || !request.parentActor.trim())
      throw new Error("intent and parent actor are required");
    if (existsSync(this.root)) throw new Error("work destination already exists");
    if (!existsSync(dirname(this.root))) throw new Error("work parent must exist");
    const release = consumeRelease(artifact, request);
    if (request.completedPrerequisites.some((id) => !release.externalPrerequisites.includes(id)))
      throw new Error("only external prerequisites may be attested");
    const work: Work = {
      schemaVersion: 1,
      revision: 0,
      release,
      intent: request.intent,
      parentActor: request.parentActor,
      allowedEffects: request.allowedEffects,
      completedPrerequisites: request.completedPrerequisites,
      assignments: [],
      receipts: [],
    };
    if (Buffer.byteLength(stableJson(work)) > 8 * 1024 * 1024)
      throw new Error("selected work exceeds bounded ledger size");
    if (!dryRun) {
      mkdirSync(this.root, { mode: 0o700 });
      writeFileSync(this.path(), stableJson(work), { flag: "wx", mode: 0o600 });
    }
    return { dryRun, work };
  }

  status(): Work {
    const work = jsonFile(this.path()) as Work;
    if (
      work?.schemaVersion !== 1 ||
      !Number.isSafeInteger(work.revision) ||
      work.revision < 0 ||
      !Array.isArray(work.assignments) ||
      !Array.isArray(work.receipts) ||
      !Array.isArray(work.release?.operations)
    )
      throw new Error("invalid work record");
    return work;
  }

  private change(revision: number, dryRun: boolean, update: (work: Work) => void): unknown {
    const action = () => {
      const work = this.status();
      if (work.revision !== revision) throw new Error("stale work revision");
      update(work);
      work.revision += 1;
      if (Buffer.byteLength(stableJson(work)) > 8 * 1024 * 1024)
        throw new Error("work ledger exceeds size limit");
      if (!dryRun) writeRecord(this.path(), work);
      return { dryRun, work };
    };
    return dryRun ? action() : withWriter(this.root, action);
  }

  assign(
    operation: string,
    request: {
      actor: string;
      kind: "direct" | "delegated";
      capabilities: ExecutionCapabilities;
      environment?: string;
      session?: string;
    },
    revision: number,
    dryRun = false,
  ): unknown {
    return this.change(revision, dryRun, (work) => {
      const op = work.release.operations.find((entry) => entry.id === operation);
      if (!op) throw new Error("operation outside selected work");
      if (!request.actor.trim() || !["direct", "delegated"].includes(request.kind))
        throw new Error("invalid assignment actor/kind");
      if (request.kind === "direct" && request.actor !== work.parentActor)
        throw new Error("direct executor must be the personal agent");
      if (request.kind === "delegated" && request.actor === work.parentActor)
        throw new Error("delegated executor must differ from personal agent");
      // Older ledgers may contain duplicate attempts or self-attestations.
      const completed = new Set(
        work.completedPrerequisites.filter((id) => work.release.externalPrerequisites.includes(id)),
      );
      const successful = new Set(
        work.receipts
          .filter((entry) => entry.outcome === "completed")
          .map((entry) => entry.assignment),
      );
      for (const assignment of work.assignments) {
        if (successful.has(assignment.id)) completed.add(assignment.operation);
        else completed.delete(assignment.operation);
      }
      if (completed.has(operation))
        throw new Error("operation already completed in this work instance");
      if (op.prerequisites.some((id) => !completed.has(id)))
        throw new Error("operation prerequisites are incomplete");
      if (
        work.assignments.some((entry) => entry.operation === operation && entry.status === "active")
      )
        throw new Error("operation already has an active assignment");
      const declared = {
        ...request.capabilities,
        independent: request.kind === "delegated" && request.capabilities.independent,
        workspace: !!request.environment && request.capabilities.workspace,
      };
      // Reuse the same public requirement evaluation as package inspection.
      const missing = evaluate(op.requirements ?? {}, declared);
      if (missing.length) throw new Error(`missing capabilities: ${missing.join(", ")}`);
      if (request.environment) {
        const environment = new EnvironmentComposer(request.environment).inspect();
        if (environment.inventory.status !== "ready")
          throw new Error("assignment environment is not prepared");
        if (
          work.assignments.some(
            (entry) => entry.status === "active" && entry.environment === environment.root,
          )
        )
          throw new Error("environment is already assigned to an active executor");
      }
      if (
        op.requirements?.independent &&
        work.receipts.some((receipt) => {
          const assignment = work.assignments.find((entry) => entry.id === receipt.assignment);
          return (
            receipt.outcome === "completed" &&
            assignment?.actor === request.actor &&
            op.prerequisites.includes(assignment.operation)
          );
        })
      )
        throw new Error("independent executor performed prerequisite work");
      work.assignments.push({
        id: dryRun ? "planned-assignment" : randomUUID(),
        operation,
        actor: request.actor,
        kind: request.kind,
        status: "active",
        ...(request.environment ? { environment: ordinaryPath(request.environment) } : {}),
        ...(request.session ? { session: request.session } : {}),
      });
    });
  }

  handoff(id: string, note: string, revision: number, dryRun = false): unknown {
    if (!note.trim()) throw new Error("handoff note is required");
    return this.change(revision, dryRun, (work) => {
      const assignment = work.assignments.find((entry) => entry.id === id);
      if (assignment?.status !== "active") throw new Error("assignment is not active");
      assignment.status = "handed-off";
      assignment.handoff = note;
    });
  }

  receipt(
    id: string,
    outcome: "completed" | "failed",
    evidence: string[],
    revision: number,
    dryRun = false,
  ): unknown {
    if (!["completed", "failed"].includes(outcome) || !evidence.length)
      throw new Error("receipt needs an outcome and evidence");
    return this.change(revision, dryRun, (work) => {
      const assignment = work.assignments.find((entry) => entry.id === id);
      if (assignment?.status !== "active") throw new Error("late or inactive assignment receipt");
      const hashes: [string, string][] = [];
      for (const path of evidence) {
        assertPortablePath(path);
        ordinaryPath(join(this.root, path));
        hashes.push([path, digest(regularBytes(join(this.root, path)))]);
      }
      assignment.status = "completed";
      work.receipts.push({
        assignment: id,
        outcome,
        evidence,
        evidenceDigests: Object.fromEntries(hashes),
      });
    });
  }
}

import { missingCapabilities as evaluate } from "../core/execution.js";
