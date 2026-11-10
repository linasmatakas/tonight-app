import express, { Router, Request, Response, NextFunction } from 'express';
import fs from 'fs';
import path from 'path';

export const storybookRouter = Router();

const storybookStaticPath = path.join(process.cwd(), 'storybook-static');

storybookRouter.use((req: Request, res: Response, next: NextFunction) => {
  const pathWithoutQuery = req.originalUrl.split('?')[0];
  if (pathWithoutQuery === '/storybook') {
    const queryIndex = req.originalUrl.indexOf('?');
    const queryString = queryIndex !== -1 ? req.originalUrl.slice(queryIndex) : '';
    res.redirect(301, `/storybook/${queryString}`);
    return;
  }
  next();
});

/**
 * Storybook's Manager UI renders stories inside its own internal `<iframe src="iframe.html">`.
 * The Cloud Run container's outer Nginx proxy runs `sub_filter '</head>' '<script src="/_aistudio-iframe.js">...</head>'`
 * with `sub_filter_once on`. Placing `<!-- </head> -->` before `</head>` in `iframe.html` absorbs the
 * single `sub_filter` replacement inside an HTML comment so `/_aistudio-iframe.js` does not hijack
 * `window.fetch` inside Storybook's internal preview iframe.
 */
storybookRouter.get('/iframe.html', (_req: Request, res: Response, next: NextFunction) => {
  const iframeHtmlPath = path.join(storybookStaticPath, 'iframe.html');
  if (!fs.existsSync(iframeHtmlPath)) {
    next();
    return;
  }

  const html = fs.readFileSync(iframeHtmlPath, 'utf8');
  res.setHeader('Content-Type', 'text/html; charset=UTF-8');
  res.send(html.replace('</head>', '<!-- </head> -->\n</head>'));
});

storybookRouter.use(express.static(storybookStaticPath));
