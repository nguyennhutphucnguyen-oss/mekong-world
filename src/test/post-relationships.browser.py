"""Live regression: requires a fresh lovable auth-session --json --self first.
Run with Python; screenshots are kept outside the repository.
"""
import asyncio
from pathlib import Path
from playwright.async_api import async_playwright
from lovable_playwright_defaults import signed_in_context

ROOT = "http://localhost:8080"
POST = "b1702be1-22ca-4110-b724-d41c0b74090d"
PLACE = "e4dda56e-a6c5-4a6f-88fb-c1d22c6246e5"
HANDLE = "explorer_internation"
SURFACES = [
    ("Home", "/"),
    ("Flow", "/flow"),
    ("Public profile", f"/u/{HANDLE}"),
    ("Post detail", f"/community?moment={POST}"),
    ("Gallery", "/gallery"),
    ("Place reviews", f"/places/{PLACE}"),
]

async def main():
    screenshots = Path("/tmp/browser/post-relationships")
    screenshots.mkdir(parents=True, exist_ok=True)
    async with async_playwright() as playwright:
        browser = await playwright.chromium.launch(headless=True)
        context = await browser.new_context()
        await context.add_init_script("if (location.origin === 'http://localhost:8080') localStorage.setItem('mekong-onboarding-introduced', '1');")
        page = await context.new_page()
        faults = []
        page.on("pageerror", lambda error: faults.append(str(error)))
        async def inspect_response(response):
            if "_serverFn" in response.url or "/rest/v1/" in response.url:
                try:
                    body = await response.text()
                    if "PGRST201" in body or "more than one relationship" in body.lower():
                        faults.append("Ambiguous relationship response")
                except Exception:
                    pass
        page.on("response", inspect_response)
        for label, path in SURFACES:
            await page.goto(ROOT + path, wait_until="domcontentloaded")
            await page.wait_for_timeout(4500)
            if label == "Post detail":
                await page.locator(".moment-card").first.wait_for(state="visible", timeout=60000)
            if label == "Flow":
                await page.locator(".flow-snap").first.wait_for(state="visible", timeout=30000)
            if label == "Gallery":
                await page.locator(".moment-card").first.wait_for(state="visible", timeout=30000)
            text = await page.locator("body").inner_text()
            assert page.url.split("?")[0] == (ROOT + path).split("?")[0], label + " unexpected redirect"
            assert "more than one relationship" not in text.lower(), label
            assert "Chưa thể tải trang" not in text, label + " reached error boundary"
            assert "Link Pi Network to continue" not in text, label + " blocked by legacy linking"
            assert "Liên kết Pi Network để tiếp tục" not in text, label + " blocked by legacy linking"
            await page.screenshot(path=str(screenshots / (label.lower().replace(" ", "-") + ".png")))
            print(label, "opened", page.url, "content:", (await page.locator("main").inner_text())[:120].replace("\n", " | "))
        assert not faults, faults
        owner = await signed_in_context(browser)
        owner_page = await owner.new_page()
        await owner_page.goto(ROOT + "/profile", wait_until="domcontentloaded")
        await owner_page.wait_for_timeout(4000)
        text = await owner_page.locator("body").inner_text()
        await owner_page.screenshot(path=str(screenshots / "profile-grid.png"))
        select = (Path(__file__).parents[1] / "lib/mekong/post-select.ts").read_text().split('"')[1]
        result = await owner_page.evaluate("""async (select) => {
          const { supabase } = await import('/src/integrations/supabase/client.ts');
          const {data: {user}, error} = await supabase.auth.getUser();
          if (error || !user) return {authenticated: false};
          const r = await supabase.from('posts').select(select).eq('user_id', user.id).limit(100);
          return {authenticated: true, error: r.error?.code ?? null, count: r.data?.length ?? 0};
        }""", select)
        assert result.get("authenticated"), "Owner query was signed out"
        assert result.get("error") is None, result
        print("Profile author query passed:", result["count"], "rows")
        if "Liên kết Pi Network để tiếp tục" in text or "Link Pi Network to continue" in text:
            print("Profile grid UI BLOCKED by the unchanged legacy Pi-link gate; authenticated author query verified")
        else:
            assert "Chưa thể tải trang" not in text
            print("Profile grid UI opened")
        await browser.close()

asyncio.run(main())