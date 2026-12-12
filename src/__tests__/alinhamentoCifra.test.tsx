import { render } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { ChordViewer } from '../components/ChordViewer';

describe('acorde em cima da letra', () => {
  it('linha de acordes e linha de letra têm o mesmo recuo dentro de um trecho com cantor', () => {
    const { container } = render(<ChordViewer text={'[Voz: Jhow]\nBm        G\nPorque dele e por ele'} />);
    const [acordes, letra] = Array.from(container.querySelectorAll('.whitespace-pre-wrap'));
    const recuo = (el: Element) => el.className.split(' ').filter((c) => /^(pl-|border-l)/.test(c)).sort();
    expect(recuo(letra).length).toBeGreaterThan(0);
    expect(recuo(acordes)).toEqual(recuo(letra));
  });
});
