import puppeteer from "puppeteer-core";

const base = (process.env.PLAINWORK_URL ?? "http://127.0.0.1:5173/cringedin").replace(/\/$/, "");
const out = process.env.PLAINWORK_SHOTS ?? "/opt/cursor/artifacts";

const browser = await puppeteer.launch({
  executablePath: process.env.CHROME_PATH ?? "/usr/local/bin/google-chrome",
  headless: true,
  args: ["--no-sandbox", "--disable-dev-shm-usage", "--hide-scrollbars"],
});

const problems = [];

function fail(message) {
  problems.push(message);
  console.error("FAIL", message);
}

async function prepare(page) {
  page.on("dialog", (dialog) => dialog.accept());
  page.on("pageerror", (error) => problems.push(`pageerror: ${error.message}`));
}

async function settle(page) {
  await page.evaluate(async () => {
    await document.fonts.ready;
  });
  await new Promise((resolve) => setTimeout(resolve, 120));
}

async function shot(page, name) {
  if (process.env.SKIP_SHOTS === "1") return;
  await settle(page);
  const path = `${out}/${name}.png`;
  await page.screenshot({ path, fullPage: false });
  console.log("shot", path);
}

async function signIn(page, email) {
  await page.goto(`${base}/signin`, { waitUntil: "networkidle0" });
  await page.evaluate(() => document.querySelector("details")?.setAttribute("open", ""));
  await page.click(`[data-email="${email}"]`);
  await page.waitForSelector("[data-testid=feed-page]");
}

async function setField(page, label, value) {
  const ok = await page.evaluate((label, value) => {
    const labels = [...document.querySelectorAll("label")];
    const match = labels.find((element) => (element.textContent ?? "").trim().startsWith(label));
    const id = match?.getAttribute("for");
    const field = id ? document.getElementById(id) : match?.querySelector("input, textarea, select");
    if (!(field instanceof HTMLInputElement || field instanceof HTMLTextAreaElement || field instanceof HTMLSelectElement)) {
      return false;
    }
    const prototype =
      field instanceof HTMLTextAreaElement
        ? HTMLTextAreaElement.prototype
        : field instanceof HTMLSelectElement
          ? HTMLSelectElement.prototype
          : HTMLInputElement.prototype;
    const setter = Object.getOwnPropertyDescriptor(prototype, "value")?.set;
    setter?.call(field, value);
    field.dispatchEvent(new Event("input", { bubbles: true }));
    field.dispatchEvent(new Event("change", { bubbles: true }));
    return true;
  }, label, value);
  if (!ok) fail(`could not fill ${label}`);
}

async function clickText(page, text) {
  const ok = await page.evaluate((text) => {
    const element = [...document.querySelectorAll("button")].find((node) => (node.textContent ?? "").trim() === text);
    if (!(element instanceof HTMLElement)) return false;
    element.click();
    return true;
  }, text);
  if (!ok) fail(`could not click ${text}`);
}

async function visibleTypes(page) {
  return page.evaluate(() => {
    const limit = window.innerHeight - 8;
    return [...document.querySelectorAll("[data-testid=post-card]")].map((element) => {
      const box = element.getBoundingClientRect();
      return {
        type: element.getAttribute("data-type"),
        top: Math.round(box.top),
        bottom: Math.round(box.bottom),
        visible: box.top < limit && box.bottom > 70,
      };
    });
  });
}

const shots = await browser.createBrowserContext();
const desktop = await shots.newPage();
await prepare(desktop);
await desktop.setViewport({ width: 1280, height: 800, deviceScaleFactor: 1 });
await signIn(desktop, "mara@northmill.example");
await shot(desktop, "board_feed_desktop");
console.log("feed desktop cards", await visibleTypes(desktop));

const brand = await desktop.$eval(".brand-name", (node) => node.textContent);
if (brand !== "CringedIn") fail(`brand text is ${brand}`);
const oldName = await desktop.evaluate(() => document.body.innerText.includes("Plainwork") || document.body.innerText.includes("cringeIn"));
if (oldName) fail("an old site name is still visible");
const featured = await desktop.evaluate(() => /featured opportunity/i.test(document.body.innerText));
if (featured) fail("featured placement panel is on the feed");
const seekingApply = await desktop.evaluate(() =>
  [...document.querySelectorAll('[data-type="seeking"] a, [data-type="seeking"] button')].some(
    (element) => (element.textContent ?? "").trim() === "Apply",
  ),
);
if (seekingApply) fail("a looking-for-work row shows Apply");

await desktop.goto(`${base}/compose`, { waitUntil: "networkidle0" });
await desktop.waitForSelector("[data-testid=composer-choices]");
const desktopChoices = await desktop.$$eval("[data-choice]", (nodes) => nodes.map((node) => node.getAttribute("data-choice")));
if (desktopChoices.join() !== "opening,seeking") fail(`composer choices ${desktopChoices.join()}`);
const textareaOnChoice = await desktop.$("textarea");
if (textareaOnChoice) fail("composer shows a free text box before a post type is chosen");
await shot(desktop, "board_composer_desktop");

await desktop.goto(`${base}/people/u_jonah`, { waitUntil: "networkidle0" });
await desktop.waitForSelector("[data-testid=profile-page]");
await shot(desktop, "board_profile_desktop");

await desktop.goto(`${base}/jobs`, { waitUntil: "networkidle0" });
await desktop.waitForSelector("[data-testid=jobs-page]");
await shot(desktop, "board_jobs_desktop");
const jobsFeatured = await desktop.evaluate(() => /featured opportunity/i.test(document.body.innerText));
if (jobsFeatured) fail("featured placement panel is on jobs");

await desktop.goto(`${base}/messages/t_mara_nina`, { waitUntil: "networkidle0" });
await desktop.waitForSelector("[data-testid=conversation]");
await desktop.waitForFunction(() => document.body.innerText.includes("Jonah asked about our survey season"));
await shot(desktop, "board_messages_desktop");

const mobile = await shots.newPage();
await prepare(mobile);
await mobile.setViewport({ width: 390, height: 844, deviceScaleFactor: 1 });
await mobile.goto(`${base}/`, { waitUntil: "networkidle0" });
await mobile.waitForSelector("[data-testid=feed-page]");
await shot(mobile, "board_feed_mobile");
console.log("feed mobile cards", await visibleTypes(mobile));
const mobileApply = await mobile.evaluate(() => {
  const limit = window.innerHeight - 8;
  const card = [...document.querySelectorAll('[data-testid="post-card"][data-type="opening"]')].find((element) => {
    const box = element.getBoundingClientRect();
    return box.top < limit && box.top > 0;
  });
  const apply = card?.querySelector("a.apply");
  if (!(apply instanceof HTMLElement)) return null;
  const box = apply.getBoundingClientRect();
  return { top: Math.round(box.top), bottom: Math.round(box.bottom), height: window.innerHeight };
});
console.log("mobile apply", mobileApply);
if (!mobileApply || mobileApply.top < 64 || mobileApply.bottom > mobileApply.height - 8) {
  fail("Apply is not fully visible on a job-opening card in the mobile feed");
}

await mobile.goto(`${base}/compose`, { waitUntil: "networkidle0" });
await mobile.waitForSelector("[data-choice=seeking]");
const seekingBox = await mobile.$eval("[data-choice=seeking]", (element) => {
  const box = element.getBoundingClientRect();
  return { top: box.top, bottom: box.bottom, height: window.innerHeight };
});
console.log("seeking card", seekingBox);
if (seekingBox.top < 0 || seekingBox.bottom > seekingBox.height - 8) {
  fail("looking-for-work choice is outside the mobile viewport");
}
await shot(mobile, "board_composer_mobile");

await mobile.goto(`${base}/people/u_jonah`, { waitUntil: "networkidle0" });
await mobile.waitForSelector("[data-testid=profile-page]");
await shot(mobile, "board_profile_mobile");

await mobile.goto(`${base}/jobs`, { waitUntil: "networkidle0" });
await mobile.waitForSelector("[data-testid=jobs-page]");
await shot(mobile, "board_jobs_mobile");

await mobile.goto(`${base}/messages/t_mara_nina`, { waitUntil: "networkidle0" });
await mobile.waitForFunction(() => document.body.innerText.includes("pointed him at the Ostler posting"));
await shot(mobile, "board_messages_mobile");

const flows = await browser.createBrowserContext();
const flow = await flows.newPage();
await prepare(flow);
await flow.setViewport({ width: 1280, height: 800, deviceScaleFactor: 1 });
await signIn(flow, "mara@northmill.example");

const types = await flow.$$eval("[data-testid=post-card]", (nodes) => nodes.map((node) => node.getAttribute("data-type")));
if (!types.includes("opening") || !types.includes("seeking")) fail(`feed types ${types.join()}`);
if (types.some((type) => type !== "opening" && type !== "seeking")) fail("feed rendered a forbidden post");

await flow.goto(`${base}/compose`, { waitUntil: "networkidle0" });
await flow.click("[data-choice=opening]");
await flow.waitForSelector("[data-testid=post-form]");
await setField(flow, "Role", "Mill clerk");
await setField(flow, "Company", "Northmill Paper");
await setField(flow, "Location", "Portland, Oregon");
await setField(flow, "Workplace", "on-site");
await setField(flow, "Employment", "full-time");
await setField(flow, "The work", "You answer the office phone, file the order slips, and keep the shipping desk in order.");
await clickText(flow, "Publish opening");
await flow.waitForFunction(() => location.pathname.includes("/p/"));
await flow.waitForFunction(() => document.body.innerText.includes("Mill clerk"));
await setField(flow, "Comment", "Is this the office, or the floor?");
await clickText(flow, "Comment");
await flow.waitForFunction(() => document.body.innerText.includes("Is this the office, or the floor?"));
await clickText(flow, "Noted");
await flow.waitForFunction(() => {
  const button = [...document.querySelectorAll("button")].find((node) => (node.textContent ?? "").trim().startsWith("Noted"));
  return button?.getAttribute("aria-pressed") === "true";
});

await flow.goto(`${base}/jobs?tab=looking`, { waitUntil: "networkidle0" });
await flow.waitForSelector("[data-type=seeking]");
const lookingApply = await flow.evaluate(() =>
  [...document.querySelectorAll("a, button")].some((element) => (element.textContent ?? "").trim() === "Apply"),
);
if (lookingApply) fail("people looking shows an Apply control");

await flow.goto(`${base}/jobs?tab=openings`, { waitUntil: "networkidle0" });
await flow.select("select", "remote");
await flow.waitForFunction(() => document.body.innerText.includes("Copy editor") && !document.body.innerText.includes("Press operator"));

await flow.goto(`${base}/network`, { waitUntil: "networkidle0" });
await flow.waitForFunction(() => document.body.innerText.includes("Leo Brandt"));
await flow.evaluate(() => {
  const item = [...document.querySelectorAll(".block")].find((node) => node.textContent?.includes("Leo Brandt"));
  const button = [...(item?.querySelectorAll("button") ?? [])].find((node) => node.textContent?.trim() === "Accept");
  button?.click();
});
await flow.waitForFunction(() => document.body.innerText.includes("No requests waiting."));

await flow.goto(`${base}/search?q=nurse`, { waitUntil: "networkidle0" });
await flow.waitForFunction(() => document.body.innerText.includes("Night nurse") && document.body.innerText.includes("Quiet Harbor Clinics"));

await flow.goto(`${base}/me`, { waitUntil: "networkidle0" });
await clickText(flow, "Sign out");
await flow.waitForSelector(".auth");
await signIn(flow, "leo@brandt.example");
await flow.goto(`${base}/p/p_survey`, { waitUntil: "networkidle0" });
await setField(flow, "Note", "I can draft the week's notes as well as run the rod. Applying on the posting.");
await clickText(flow, "Send application");
await flow.waitForFunction(() => document.body.innerText.includes("Application sent"));

await flow.goto(`${base}/messages?with=u_nina`, { waitUntil: "networkidle0" });
await flow.waitForFunction(() => document.body.innerText.includes("I will apply on the posting."));
await setField(flow, "Message", "I applied on the posting.");
await clickText(flow, "Send");
await flow.waitForFunction(() => document.body.innerText.includes("I applied on the posting."));

await flow.goto(`${base}/me`, { waitUntil: "networkidle0" });
await clickText(flow, "Sign out");
await flow.waitForSelector(".auth");
await flow.goto(`${base}/signup`, { waitUntil: "networkidle0" });
await setField(flow, "Name", "Ada Moss");
await setField(flow, "Email", "ada@moss.example");
await setField(flow, "Password", "notice1");
await setField(flow, "Headline", "Estimator");
await clickText(flow, "Create account");
await flow.waitForSelector("[data-testid=feed-page]");
await flow.goto(`${base}/compose`, { waitUntil: "networkidle0" });
await flow.click("[data-choice=seeking]");
await flow.waitForSelector("[data-testid=post-form]");
await setField(flow, "Role", "Estimator");
await setField(flow, "Where you can work", "Portland, or remote");
await setField(flow, "The note", "I price small commercial jobs and I want a desk that already has work.");
await clickText(flow, "Publish note");
await flow.waitForFunction(() => {
  const text = document.body.textContent ?? "";
  return text.includes("Estimator") && text.includes("Looking for work");
});

await flow.evaluate(() => {
  const raw = JSON.parse(localStorage.getItem("plainwork.v1") ?? "{}");
  raw.posts.unshift({
    type: "status",
    id: "p_hack",
    authorId: raw.sessionUserId,
    body: "Thrilled to announce a personal milestone.",
    createdAt: new Date().toISOString(),
  });
  localStorage.setItem("plainwork.v1", JSON.stringify(raw));
});
await flow.reload({ waitUntil: "networkidle0" });
const leaked = await flow.evaluate(() => document.body.innerText.includes("Thrilled to announce"));
if (leaked) fail("a forged status post stayed on the board");
const stillThere = await flow.evaluate(() => document.body.innerText.includes("I price small commercial jobs"));
if (!stillThere) fail("the allowed note disappeared with the forged post");

await browser.close();

if (problems.length) {
  console.error(problems.join("\n"));
  process.exit(1);
}
console.log("preview ok");
