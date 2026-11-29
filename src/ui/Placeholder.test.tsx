import { render, screen } from '@testing-library/react-native';

import { Placeholder } from './Placeholder';

describe('Placeholder', () => {
  it('renders the route name', async () => {
    await render(<Placeholder route="/people" />);
    expect(screen.getByText('/people')).toBeTruthy();
  });
});
