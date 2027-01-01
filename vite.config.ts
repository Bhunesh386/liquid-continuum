import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import type { ServerResponse } from 'node:http'
import { defineConfig } from 'vite'
import { metadata, portfolio, publicOrigin, searchFiles } from './scripts/site.ts'

function missing(response: ServerResponse, html: string) {
  response.writeHead(404, { 'Content-Type': 'text/html; charset=utf-8', 'X-Robots-Tag': 'noindex' })
  response.end(html)
}

export default defineConfig(({ command, isPreview }) => {
  const home = command === 'build' && !isPreview ? publicOrigin(process.env.SITE_URL) : undefined
  const { robots, sitemap } = searchFiles(home)
  return {
    appType: 'mpa',
    build: { rolldownOptions: { input: ['index.html', '404.html'] } },
    plugins: [
      {
        name: 'portfolio-pages',
        transformIndexHtml: {
          order: 'pre',
          handler(html, ctx) {
            if (ctx.path !== '/index.html') return html
            return portfolio(html).replace('<!-- portfolio metadata -->', metadata(home))
          },
        },
        generateBundle() {
          this.emitFile({ type: 'asset', fileName: 'robots.txt', source: robots })
          if (sitemap) this.emitFile({ type: 'asset', fileName: 'sitemap.xml', source: sitemap })
        },
        configureServer(server) {
          server.middlewares.use('/robots.txt', (_req, res) => {
            res.setHeader('Content-Type', 'text/plain')
            res.end(robots)
          })
          // After Vite serves modules and assets, leave the homepage to the HTML middleware.
          return () =>
            server.middlewares.use((req, res, next) => {
              if (['/', '/index.html'].includes(req.url?.split('?')[0] ?? '')) return next()
              const source = readFileSync(resolve(server.config.root, '404.html'), 'utf8')
              server
                .transformIndexHtml('/404.html', source)
                .then((html) => missing(res, html))
                .catch(next)
            })
        },
        configurePreviewServer(server) {
          const page = readFileSync(
            resolve(server.config.root, server.config.build.outDir, '404.html'),
            'utf8',
          )
          server.middlewares.use('/404.html', (_req, res) => missing(res, page))
          return () =>
            server.middlewares.use((req, res, next) => {
              if (['/', '/index.html'].includes(req.url?.split('?')[0] ?? '')) return next()
              missing(res, page)
            })
        },
      },
    ],
  }
})
