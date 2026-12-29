/**
 * The files `dd-dev init` writes (spec:init), imported as text so that Bun inlines them into the bundled CLI.
 * The process ADRs are adapted from dd-dev's own ADRs for an adopter (ADR-init-00001).
 */
import agentsAdrs from "./templates/agents-adrs.md" with { type: "text" };
import agentsLinks from "./templates/agents-links.md" with { type: "text" };
import adrTemplate from "./templates/adr.md" with { type: "text" };
import prTemplate from "./templates/pull_request_template.md" with { type: "text" };
import specTemplate from "./templates/spec.md" with { type: "text" };
import p01 from "./process-adrs/shared-00001-when-a-choice-needs-an-adr.md" with { type: "text" };
import p02 from "./process-adrs/shared-00002-madr-full-template.md" with { type: "text" };
import p03 from "./process-adrs/shared-00003-one-decision-per-adr.md" with { type: "text" };
import p04 from "./process-adrs/shared-00004-scoped-ids.md" with { type: "text" };
import p05 from "./process-adrs/shared-00005-scope-is-capability-or-shared.md" with { type: "text" };
import p06 from "./process-adrs/shared-00006-spec-cites-accepted-adrs-code-cites-spec.md" with { type: "text" };
import p07 from "./process-adrs/shared-00007-revise-in-place-supersede-on-new-option.md" with { type: "text" };
import p08 from "./process-adrs/shared-00008-decision-changes-only-in-its-own-adr.md" with { type: "text" };
import p09 from "./process-adrs/shared-00009-behaviours-in-spec-cited-by-tests.md" with { type: "text" };
import p10 from "./process-adrs/shared-00010-behaviour-changes-in-two-steps.md" with { type: "text" };
import p11 from "./process-adrs/shared-00011-agent-proposals-need-a-person-to-decide.md" with { type: "text" };
import p12 from "./process-adrs/shared-00012-agents-md-only-instruction-file.md" with { type: "text" };
import p13 from "./process-adrs/shared-00013-documents-under-docs.md" with { type: "text" };
import p14 from "./process-adrs/shared-00014-adr-holds-commitments-spec-holds-definition.md" with { type: "text" };

import skillBuild from "./skills/ddd-build/SKILL.md" with { type: "text" };
import skillDecide from "./skills/ddd-decide/SKILL.md" with { type: "text" };
import skillExplore from "./skills/ddd-explore/SKILL.md" with { type: "text" };
import skillReview from "./skills/ddd-review/SKILL.md" with { type: "text" };
import skillSpec from "./skills/ddd-spec/SKILL.md" with { type: "text" };

export { adrTemplate, agentsAdrs, agentsLinks, prTemplate, specTemplate };

/** The workflow skills by folder name, in step order (ADR-init-00003). */
export const SKILLS: [string, string][] = [
  ["ddd-explore", skillExplore],
  ["ddd-decide", skillDecide],
  ["ddd-spec", skillSpec],
  ["ddd-build", skillBuild],
  ["ddd-review", skillReview],
];

/** The process ADRs by file name, in ID order. */
export const PROCESS_ADRS: [string, string][] = [
  ["shared-00001-when-a-choice-needs-an-adr.md", p01],
  ["shared-00002-madr-full-template.md", p02],
  ["shared-00003-one-decision-per-adr.md", p03],
  ["shared-00004-scoped-ids.md", p04],
  ["shared-00005-scope-is-capability-or-shared.md", p05],
  ["shared-00006-spec-cites-accepted-adrs-code-cites-spec.md", p06],
  ["shared-00007-revise-in-place-supersede-on-new-option.md", p07],
  ["shared-00008-decision-changes-only-in-its-own-adr.md", p08],
  ["shared-00009-behaviours-in-spec-cited-by-tests.md", p09],
  ["shared-00010-behaviour-changes-in-two-steps.md", p10],
  ["shared-00011-agent-proposals-need-a-person-to-decide.md", p11],
  ["shared-00012-agents-md-only-instruction-file.md", p12],
  ["shared-00013-documents-under-docs.md", p13],
  ["shared-00014-adr-holds-commitments-spec-holds-definition.md", p14],
];
