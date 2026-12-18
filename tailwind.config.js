// Builds css/home.css, the Tailwind styles of the homepage (index.html), ahead of time,
// so browsers no longer download and run Tailwind's 400 KB in-browser compiler.
//
// After adding or changing Tailwind classes in index.html, rebuild:
//   npx --yes tailwindcss@3.4.17 -c tailwind.config.js -i css/home.tailwind.css -o css/home.css --minify
// .github/workflows/build-home-css.yml also rebuilds it on every push to main that touches index.html.
module.exports = {
    content: ['./index.html'],
    theme: {
        extend: {
            fontFamily: {
                sans: ['Helvetica Neue', 'Helvetica', 'Arial', 'sans-serif'],
                serif: ['Newsreader', 'serif'],
                title: ['Newsreader', 'serif'],
                masthead: ['Chomsky', 'UnifrakturMaguntia', 'cursive'],
            },
            colors: {
                brand: {
                    gray: '#dfdfdf',
                    text: '#333333',
                    dark: '#121212',
                    link: '#326891'
                }
            }
        }
    }
};
