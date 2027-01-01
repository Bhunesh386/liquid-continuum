import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import type { ServerResponse } from 'node:http'
import { defineConfig, type Connect } from 'vite'
import { icons, metadata, portfolio, publicOrigin, searchFiles } from './scripts/site.ts'
import { projectHTML } from './scripts/project.ts'
import { projects, type Study } from './src/ui/studies/catalog.ts'

function missing(response: ServerResponse, html: string) {
  response.writeHead(404, { 'Content-Type': 'text/html; charset=utf-8', 'X-Robots-Tag': 'noindex' })
  response.end(html)
}

function pages(render: (study: Study) => string | Promise<string>): Connect.NextHandleFunction {
  return async (req, res, next) => {
    const [path, query] = (req.url ?? '').split(/\?(.*)/s)
    const study = projects.find((p) =>
      [p.route, p.route + '/', p.route + '/index.html'].includes(path),
    )
    if (!study || !['HEAD', 'GET'].includes(req.method ?? '')) return next()
    if (path !== study.route) {
      res.writeHead(308, { Location: study.route + (query ? '?' + query : '') })
      res.end()
      return
    }
    try {
      const html = await render(study)
      res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' })
      res.end(html)
    } catch (error) {
      next(error)
    }
  }
}

export default defineConfig(({ command, isPreview }) => {
  const home = command === 'build' && !isPreview ? publicOrigin(process.env.SITE_URL) : undefined
  const { robots, sitemap } = searchFiles(home)
  return {
    appType: 'mpa',
    build: { rolldownOptions: { input: ['index.html', 'project.html', '404.html'] } },
    plugins: [
      {
        name: 'portfolio-pages',
        transformIndexHtml: {
          order: 'pre',
          handler(html, ctx) {
            const shell = html.replace('<!-- site icons -->', icons)
            if (ctx.path !== '/index.html') return shell
            return portfolio(shell).replace('<!-- portfolio metadata -->', metadata(home))
          },
        },
        // Let Vite resolve fonts and stylesheet hashes once, then publish only real documents.
        generateBundle: {
          order: 'post',
          handler(_, bundle) {
            const shell = bundle['project.html']
            if (shell?.type !== 'asset') throw Error('Missing case study template')
            const template = String(shell.source)
            if (!template.includes('<!-- project content -->'))
              throw Error('Invalid project template')
            delete bundle['project.html']
            for (const study of projects) {
              this.emitFile({
                type: 'asset',
                fileName: study.route.slice(1) + '/index.html',
                source: projectHTML(template, study, home),
              })
            }
            this.emitFile({ type: 'asset', fileName: 'robots.txt', source: robots })
            if (sitemap) this.emitFile({ type: 'asset', fileName: 'sitemap.xml', source: sitemap })
          },
        },
        configureServer(server) {
          const read = (file: string) => readFileSync(resolve(server.config.root, file), 'utf8')
          server.middlewares.use('/robots.txt', (_req, res) => {
            res.setHeader('Content-Type', 'text/plain')
            res.end(robots)
          })
          server.middlewares.use(
            pages(async (study) =>
              projectHTML(
                await server.transformIndexHtml('/project.html', read('project.html')),
                study,
              ),
            ),
          )
          return () =>
            server.middlewares.use((req, res, next) => {
              if (['/', '/index.html'].includes(req.url?.split('?')[0] ?? '')) return next()
              server
                .transformIndexHtml('/404.html', read('404.html'))
                .then((html) => missing(res, html))
                .catch(next)
            })
        },
        configurePreviewServer(server) {
          const read = (file: string) =>
            readFileSync(resolve(server.config.root, server.config.build.outDir, file), 'utf8')
          const page = read('404.html')
          server.middlewares.use(pages((study) => read(study.route.slice(1) + '/index.html')))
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
