# Check Without a Napkin

Securely generate a print-ready check image locally in your browser.

<img src="https://github.com/kunKun-tx/check-wo-napkin/blob/main/docs/images/screenshot.png?raw=true" style="width:50%; height:auto; display: block; margin: auto" alt="app screenshot">

## Disclaimer
This project is for **educational and personal-use purposes only**. It does **not** provide legal, financial, or banking advice.  

You are responsible for complying with all applicable laws, bank policies, and security requirements in your jurisdiction and with your financial institution.

- Do **not** use this tool to create checks you are not authorized to issue.
- Output formatting and print accuracy can vary by printer, browser, and print settings. Always test with non-sensitive data before any real use.

## Rationale

The whole concept of a bank check has always fascinated me: a payee, a bank, an amount, a date, a few identifying details, and a physical medium are all it takes to authorize a transfer from an account. Over the years I’ve read about how people forged checks in the past—and how doing so is a serious crime. I’ve also heard the long-running debate about whether it’s “legit” to write a check on a random piece of paper…or even a napkin.

Yesterday I fell back into that rabbit hole. Modern checks have those strange-looking, machine-readable MICR characters (traditionally magnetic ink). And now, with mobile deposit, banks can OCR/recognize checks from a photo—often even if the check is printed with regular ink. That led to a simple question: do you even need to print a check, or do you just need a good-enough image and a few tricks?

Surely the internet must have thousands of “solutions.” But then a practical concern kicked in: who should I trust with my account and check numbers? Even if misuse is illegal, why risk it at all when the whole thing can be done locally with JavaScript?

I eventually found an implementation on GitHub:
- https://github.com/sktzofrenic/printmechecks/tree/master/printmechecks

What I wanted, though, was something that runs **fully offline** with as few external dependencies as possible. If I’m going to type sensitive numbers into a tool, I don’t want to audit a pile of minified third-party code and wonder about supply-chain risk.

That’s when I hit the first big roadblock: browsers (correctly) lock down a lot of behavior when you open an HTML file directly from disk. Yes, I could host a site on S3/B2/R2, but where’s the fun in that—especially if the goal is “works offline, no internet required”?

The obvious next step was to bundle a tiny web server, or wrap everything in Electron—except that would turn a sub-100 KB project into a 100+ MB app. I briefly drifted toward the “maybe I’ll do it in Tauri/Rust and I can finally learn all the hype about that ownership system” rabbit hole, and then it occurred to me: what if I just inline the JS and CSS into a single HTML file?

A single file you can run locally is hard to beat. No installer. No binary. Nothing to intercept. That’s when I found this excellent plugin:
- https://github.com/richardtallent/vite-plugin-singlefile

On the dependency side, the goal stayed the same: keep it minimal. Other than using Vite to bundle the code, the only two dev dependencies are:
- **Tailwind CSS**, so I don’t have to invent a thousand class names
- **vite-plugin-singlefile**, to inline the source code and assets into one standalone HTML file

From there, the rest was the fun part of frontend work: nudging pixels around until everything lines up.

For obvious reasons, the code released here is **not** the final version I used for testing—I added a few small tweaks to make it easier for some bank apps to accept. I also know someone with a valid and legal use case for this kind of tool, so I made another version with certain info hard coded in. 

Finally, to be crystal clear: this is a **proof-of-concept**. I don’t plan to fix or improve it further. Feel free to do whatever you want with it—just don’t do evil.

## Afterthoughts

1. **`vite-plugin-singlefile` is genuinely impressive.**  
	 I want to explore what’s possible with `localStorage` and local-only requests when everything is shipped as a single HTML file. It feels perfect for small tools that don’t warrant a Wails/Electron wrapper.

2. **I should have used more layout constants.**  
	 A few well-chosen constants and helper functions would have made canvas positioning more repeatable than “eyeballing it late at night.”

3. **PDF export would be a natural next step.**  
	 In a past project I used [jsPDF](https://github.com/parallax/jsPDF) to generate downloadable certificate in PDF format: Now that the check layout is already defined, adding (bulk) PDF generation should be straightforward—and it would also avoid DPI confusion when printing directly from browser

4. **There’s more I could improve, but the proof-of-concept is done.**  
	 And more importantly: I’ve got JIRA tickets to clear before the month ends, and I still need to platinum *Cult of the Lamb* before it leaves PSN+.

5. **One last thing, Codex still struggles off the happy path.**  
	 It’s helpful for scaffolding and small transforms, but once you’re dealing with real-world constraints and edge cases, your time is better spent on doing it yourself. 


## Features
- Local-only check rendering (no server required)
- Minimum external dependencies 
- Responsive and instant preview in the browser
- Export to PNG at print-friendly pixel dimensions


## Ref:
https://check21.readme.io/docs/micr-line-identification