import { readFileSync, writeFileSync } from 'node:fs'
const read = (file) => readFileSync(file, 'utf8')
const { dependencies } = JSON.parse(read('package.json'))
let output =
  'Liquid Continuum · Production notices\nEarth map courtesy NASA Blue Marble, May 2004, via NASA WorldWind\n'
for (const [name, version] of Object.entries(dependencies)) {
  const path = 'node_modules/' + name + '/'
  output +=
    '\n' +
    name +
    ' ' +
    version +
    '\n' +
    (name === 'gsap' ? JSON.parse(read(path + 'package.json')).license : read(path + 'LICENSE')) +
    '\n'
}
output +=
  '\nMeshopt decoder included via Three.js.\n' + read('node_modules/meshoptimizer/LICENSE.md')
writeFileSync('public/NOTICE.txt', output)
