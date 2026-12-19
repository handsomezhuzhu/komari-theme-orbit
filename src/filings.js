// Avoid repeating an existing filing from a custom footer.
export function filings(settings, custom = '') {
  const clean = (value) => (typeof value === 'string' ? value.trim() : '')
  const visible = custom.replace(/<[^>]*>|&nbsp;|\s/g, '')
  const icp = clean(settings.icp)
  const police = clean(settings.policeBeian)
  const code = police.replace(/\D/g, '')
  return [
    { label: icp, href: 'https://beian.miit.gov.cn/' },
    {
      badge: true,
      label: police,
      href: 'https://beian.mps.gov.cn/#/query/webSearch' + (code ? '?code=' + code : ''),
    },
  ].filter(({ label }) => label && !visible.includes(label.replace(/\s/g, '')))
}
