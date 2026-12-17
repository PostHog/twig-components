import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, statSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const packageJson = JSON.parse(readFileSync("package.json", "utf8"));
const packageName = packageJson.name;

// These are consumer import paths, so resolving package conflicts must retain them.
const consumerExports = {
  "compact": ["CompactTwig", "TwigWordmark", "CompactStayFilters"],
  "playground-panels": ["PlaygroundHome", "PlaygroundOnboarding", "PlaygroundInspectionView", "PlaygroundToolRail", "PlaygroundDock", "LabDirectory", "PlaygroundHelp", "PlaygroundInvitation", "PlaygroundExplorer", "PlaygroundLauncher"],
  "code-block": ["PlaygroundCodeBlock", "codeLanguage", "codeSegments"],
  "tooltip": ["PlaygroundTooltip", "TooltipBubble", "CopyControl", "useClipboardFeedback"],
  "wizard-command": ["WizardCommand"],
  "mcp-composer": ["McpComposer"],
  "status": ["PlaygroundStatus"],
  "ai-evidence": ["PlaygroundTraceExplorer", "PlaygroundGeneration", "PlaygroundEvaluation", "generationMessages", "generationModelLabel"],
  "replay-controls": ["ReplayControls", "RecordingControls", "replayTime"],
  "error-evidence": ["PlaygroundEvidenceStatus", "PlaygroundIssueList", "PlaygroundIssuePage", "PlaygroundStackFrames"],
  // Host features that Twig.com imports.
  "hosting": ["HostCalendarView", "HostListingEditor", "HostProfileView", "HostReservationsView", "HostStayPicker", "HostVerificationView"],
  "host": ["catalogListing", "hostAmenityOptions", "hostCharacter", "hostListing", "hostReducer", "hostStays", "parseHostState", "reservedNights"],
  "payments": ["cardLabel", "demoCardPayment", "hostPayouts", "isBookingPayment", "moneyLabel", "stayDatesLabel"],
  "payments-ui": ["CheckoutView", "HostEarningsView", "PaymentsView"],
  "protection": ["claimDecisionDue", "claimOutcome", "claimReimbursements", "claimableReservations", "newClaim", "recentGuestStays"],
  "protection-ui": ["HostClaimView", "HostProtectionView"],
  "messages": ["cannedReply", "isUnread", "messagesReducer", "nextReplyAt", "parseMessagesState", "visibleMessages"],
  "messages-ui": ["ConversationView", "InboxView"],
  "support-cases": ["caseLabel", "newSupportCase", "parseSupportState", "supportReducer", "supportReply", "supportTopicLabel"],
  "support-cases-ui": ["SupportEscalation"],
};

// Constants and initial states that Twig.com imports from the same paths.
const consumerValues = {
  "host": ["initialHostState"],
  "protection": ["claimReviewMs", "coverName"],
  "messages": ["initialMessagesState", "replyDelayMs"],
  "support-cases": ["initialSupportState", "supportAgentName", "supportReplyDelayMs", "supportTeamName"],
};

test("consumer imports retain their public components and helpers", async () => {
  for (const [path, names] of Object.entries(consumerExports)) {
    const module = await import(`${packageName}/${path}`);
    for (const name of names) assert.equal(typeof module[name], "function", `${path}: ${name}`);
  }
  for (const [path, names] of Object.entries(consumerValues)) {
    const module = await import(`${packageName}/${path}`);
    for (const name of names) assert.notEqual(module[name], undefined, `${path}: ${name}`);
  }
});

test("every concrete public import resolves to a built file and matching declarations", () => {
  for (const [path, entry] of Object.entries(packageJson.exports)) {
    if (path.includes("*")) continue;
    const target = typeof entry === "string" ? entry : entry.import;
    assert.ok(statSync(fileURLToPath(import.meta.resolve(`${packageName}/${path.slice(2)}`))).isFile(), path);
    assert.ok(statSync(target).isFile(), `${path}: ${target}`);
    if (typeof entry === "object") {
      assert.ok(statSync(entry.types).isFile(), `${path}: declarations`);
      assert.deepEqual(packageJson.typesVersions["*"][path.slice(2)], [entry.types.slice(2)], `${path}: typesVersions`);
    }
  }
});

test("distributed styles resolve every local font and image through the asset export", () => {
  for (const [path, target] of Object.entries(packageJson.exports)) {
    if (!path.endsWith(".css")) continue;
    const css = readFileSync(target, "utf8");
    for (const [, reference] of css.matchAll(/url\(\s*["']?([^"')\s]+)["']?\s*\)/g)) {
      if (/^(data:|https?:|#)/.test(reference)) continue;
      const asset = resolve(dirname(target), reference);
      assert.ok(statSync(asset).isFile(), `${path}: ${reference}`);
      const publicAsset = import.meta.resolve(`${packageName}/${reference.replace(/^\.\//, "")}`);
      assert.equal(fileURLToPath(publicAsset), asset, `${path}: exported ${reference}`);
    }
  }
});

test("workbench image URLs resolve to existing source assets", () => {
  const appUrl = new URL("../workbench/App.tsx", import.meta.url);
  const app = readFileSync(appUrl, "utf8");
  for (const [, reference] of app.matchAll(/new URL\(["']([^"']+)["'],\s*import\.meta\.url\)/g)) {
    assert.ok(statSync(fileURLToPath(new URL(reference, appUrl))).isFile(), `workbench: ${reference}`);
  }
});

test("every catalog photo is bundled for the embedded experience", async () => {
  const { stays } = await import("../dist/catalog.js");
  const { experienceAssets } = await import("../dist/experience/assets.js");
  for (const image of stays.flatMap((stay) => stay.images)) {
    const bundled = experienceAssets[image.src];
    assert.ok(bundled, `${image.src} has no bundled asset`);
    assert.ok(statSync(fileURLToPath(bundled)).isFile(), `${image.src}: ${bundled}`);
  }
});

// A missing CSS export must fail even if the remaining styles all resolve.
test("compact and full-surface styles remain separately importable", () => {
  for (const path of ["compact.css", "catalog.css", "lab.css"]) {
    const target = import.meta.resolve(`${packageName}/${path}`);
    assert.ok(statSync(fileURLToPath(target)).isFile(), path);
  }
});
