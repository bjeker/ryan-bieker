# ryanbieker.com

The personal website of Ryan Bieker, a full-stack software engineer and game developer in Austin, Texas.

**Live site:** [ryanbieker.com](https://ryanbieker.com)

![Home page with the dot-matrix name sign](imgs/preview.png)

## About the site

A single page with a dot-matrix look, drawing on vintage and streetwear design. It is written in plain HTML, CSS and JavaScript, with no frameworks and no build step.

| Tab | What you'll find |
| --- | --- |
| **Home** | Introduction, the Dot apps, featured game, highlights, what I'm doing now and a photo wall |
| **Work** | Timeline of my roles |
| **Dot** | The story behind the Dot apps and how each one gets built |
| **Portfolio** | Games and software projects, with gameplay clips |
| **Play** | Clips and images from game experiments |
| **Books** | A library shelf of what I've read and am reading |

### Details worth a look

- A header sign whose dots rearrange to spell the current tab
- A photo viewer with arrow buttons, arrow keys and swipe
- Books that open a library card when tapped
- A live Austin clock
- Reduced-motion support: animations calm down and clips wait for you to press play

## Run it locally

```sh
git clone https://github.com/bjeker/ryan-bieker.git
cd ryan-bieker
python3 -m http.server
```

Then open <http://localhost:8000>.

## Project layout

```
.
├── index.html        All page content, one section per tab
├── css/style.css     All styles, grouped under headings
├── js/main.js        All behavior, grouped under numbered headings
├── media/            Gameplay clips and cover images
│   └── wall/         Photos on the Home photo wall
├── shots/            Dot app screenshots
├── imgs/             Project images and icons
├── fonts/            Self-hosted fonts
├── resume/           Résumé PDF
├── portfolio.html    ┐
├── play.html         ├ Redirect old links to the matching tab
└── books.html        ┘
```

## Updating content

Everything below is edited in `index.html`.

**Now list:** edit the items in `<ul class="now">`, and the date just above it.

**Photo wall:** put the image in `media/wall/` (about 900 px on its longest side), then add this inside `<div class="wall">`. Set `width` and `height` to the image's real size. The viewer counts photos on its own.

```html
<button type="button">
  <img src="media/wall/name.jpg" width="900" height="675" loading="lazy" alt="What the photo shows" />
</button>
```

**Books:** add this to a shelf, inside its `<div class="row">`. Colors are `c-gold`, `c-rust`, `c-sage`, `c-denim` and `c-bone`.

```html
<button type="button" class="vol c-sage" aria-pressed="false" data-author="Author" data-shelf="Fiction">
  <span>Book title</span>
</button>
```

**Header sign:** the sign only has the letters its tab names need. A new word may need new letters added to `FONT` in `js/main.js`.

## Related projects

- [Dotcast](https://bjeker.github.io/dotcast/)
- [Dotbudget](https://bjeker.github.io/dotbudget/)
- [Dotpad](https://bjeker.github.io/dotpad/)
- [Dotplayer](https://bjeker.github.io/dotplayer/)
- [Games on itch.io](https://bjeker.itch.io)

## Credits

Fonts: [Doto](https://fonts.google.com/specimen/Doto) and [Libre Franklin](https://fonts.google.com/specimen/Libre+Franklin), both under the SIL Open Font License.

## Contact

[LinkedIn](https://www.linkedin.com/in/ryan-bieker/) · [GitHub](https://github.com/bjeker)
