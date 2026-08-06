# The US Debt Crises
**Analyses created by AI**

The purpose of this analysis is to explore the different major economic bubbles happening in the US right now, including government debt, education, healthcare, private credit, auto loans, AI infrastructure and more. Some of the debts are consumer debts, like education, healthcare, and auto loans, and some of the debt is governmental/corporate, like government debt and AI infrastructure. At the end of the day, surely it will be the people who end up holding the bag, but for now it is interesting to see how these distinct bubbles will coincide, and how they relate (or don't) to 2008.

![The US Debt Crises](assets/debt-analysis-screenshot.png)

Built as a single static site: a national-debt timeline, a household-debt breakdown, six case files (each with its own numbers, mechanism, and leading indicator to watch), and a network diagram of how the bubbles connect to each other. All figures are dated and cited by Claude; see the Sources & Methodology section at the bottom of the page itself.

## View it

To be hosted on github pages

## My analysis

<!-- TODO: add your own take here — what you think happens next, which bubble you'd bet on first, where you disagree with the page's framing, etc. -->
------ DRAFT -------
- once other countries start adopting the Yuan, there are network effects that come in -> then, even more countries start to move away from the dollar and towards the Yuan. it feels like we're at the beginning of WWII, but where we know who will 'backstop' the end of it: China. The US goes in as the fading world leader, and China comes out with the 'treaties' to ensure that trade is now conducted in Yuan. Or at least backed by it in some way.
- [RESEARCH MORE]"2025 holdings — the first time in roughly three decades gold has outranked Treasuries as the dominant reserve asset." 

## Project structure

```
.
├── index.html          # page content
├── css/
│   └── style.css        # design tokens, layout, chart styling (light + dark themes)
├── js/
│   └── charts.js         # data + chart/diagram rendering (no dependencies)
└── assets/
    └── fonts/            # self-hosted Fraunces / Archivo / IBM Plex Mono (woff2)
```

No build step, no dependencies — it's plain HTML/CSS/JS.

## Future updates

<!-- TODO: track planned changes here, e.g. -->
- [ ] Refresh the sourced figures on a regular cadence (debt totals, delinquency rates, etc. move quarterly)
- Update all analysis writing to be less AI-y
- More research on private credit bubble, auto loans, office vacancies
- Put more detail on healthcare and education

## License / attribution

Personal research project. Not investment, legal, or financial advice — see the colophon on the page for the full disclaimer.
