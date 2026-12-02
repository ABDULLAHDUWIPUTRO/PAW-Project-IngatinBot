const { renderHome } = require('../../../controllers/pageController');
const config = require('../../../config/config');

describe('controllers/pageController', () => {
  it('merender halaman index dengan nama aplikasi', () => {
    const res = { render: vi.fn() };
    renderHome({}, res);

    expect(res.render).toHaveBeenCalledTimes(1);
    expect(res.render).toHaveBeenCalledWith('index', {
      appName: config.appName
    });
  });
});