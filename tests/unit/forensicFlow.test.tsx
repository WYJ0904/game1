import { render, screen, fireEvent, cleanup } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
import { I18nProvider } from '@/modules/i18n';
import { Component as Forensics } from '@/pages/forensics/ForensicsPage';

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

it('keeps the investigation when filing early and requires an independent reversal', () => {
  vi.spyOn(window, 'scrollTo').mockImplementation(() => {});
  render(
    <I18nProvider>
      <Forensics />
    </I18nProvider>,
  );
  const button = (name: string | RegExp) => screen.getByRole('button', { name });
  const click = (name: string | RegExp) => fireEvent.click(button(name));
  expect(button('立案复核')).toBeDisabled();
  expect(screen.queryByText(/未执行/)).not.toBeInTheDocument();
  click(/Daniel Reed/);
  click('立案复核');
  const rows = [/心率/, /查看办公室/, /受理危险/, /事故告警/, /Robin 进入/];
  rows.forEach((row, i) => {
    click(row);
    click('时间位置 ' + (i + 1));
  });
  for (const row of [/争斗/, /已开始执行/]) {
    click(row);
    click(/待核假说/);
  }
  click('核验时间线');
  click('请求回执');
  click(/追踪同号/);
  const query = screen.getByRole('searchbox') as HTMLInputElement;
  const id = query.value;
  expect(id).not.toBe('');
  click('按原假说结案');
  click('签署报告');
  expect(screen.getByText(/END-C/)).toBeVisible();
  click('回到提交前');
  click('English');
  expect(screen.getByRole('searchbox')).toHaveValue(id);
  click('中文');
  click('受理记录');
  click(/检索后续执行/);
  expect(screen.getByRole('status')).toHaveTextContent('管理端');
  click('终态记录');
  click(/检索后续执行/);
  click('上报进程');
  click(/从告警回溯/);
  click('20:51');
  click('20:52');
  expect(screen.getByRole('status')).toHaveTextContent('起点太晚');
  click('20:49');
  click('20:52');
  click('指标波动');
  click(/与活体反应/);
  click('残骸分析');
  click(/核对伤情/);
  expect(screen.queryByRole('button', { name: '重审供词' })).toBeNull();
  click('签收记录');
  click(/核对故障/);
  click('重审供词');
  click(/界面跳出/);
  expect(screen.getByRole('status')).toHaveTextContent('回执和告警');
  click(/是我杀/);
  click('修正死因并签署');
  expect(screen.getByText(/END-D/)).toBeVisible();
});
