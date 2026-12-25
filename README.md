# ryan-bieker

Personal website, [ryanbieker.com](https://ryanbieker.com). Plain HTML, CSS and JavaScript with no build step.

## Layout

| Path | What it holds |
| --- | --- |
| `index.html` | All page content, one section per tab |
| `css/style.css` | All styles, grouped under headings |
| `js/main.js` | All behavior, grouped under numbered headings |
| `media/` | Gameplay clips and photos (`media/wall/` is the photo wall) |
| `shots/` | Dot app screenshots |
| `imgs/` | Project images and icons |
| `fonts/`, `resume/` | Self-hosted fonts and the résumé PDF |

`portfolio.html`, `play.html` and `books.html` redirect old links to the matching tab.

## Run locally

```
python3 -m http.server
```

Then open http://localhost:8000.
