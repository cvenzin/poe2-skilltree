import { renderToStaticMarkup } from 'react-dom/server';
import { expect, it } from 'vitest';
import BuildNameField from '../src/ui/BuildNameField';

it.each(['', '   '])('explains a blank build name (%j) next to the invalid input', (value) => {
  const html = renderToStaticMarkup(<BuildNameField value={value} onChange={() => {}} />);
  const description = /aria-describedby="([^"]+)"/.exec(html)?.[1];
  expect(description).toBeTruthy();
  expect(html).toContain('aria-invalid="true"');
  expect(html).toContain(`id="${description}" role="status">Enter a build name.`);
});

it('keeps a nonblank name unchanged and omits the error', () => {
  const html = renderToStaticMarkup(<BuildNameField value=" My build " onChange={() => {}} />);
  expect(html).toContain('value=" My build "');
  expect(html).not.toContain('aria-describedby');
  expect(html).not.toContain('Enter a build name.');
});
