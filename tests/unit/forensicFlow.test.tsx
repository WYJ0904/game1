import { WorkbenchProvider, useWorkbenchSession } from '@/modules/workbench';
import {
  createInitialCaseProgress,
  evaluateCaseTriggerCitations,
} from '@/content/engine';
import { render, screen, fireEvent, cleanup } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
import { I18nProvider } from '@/modules/i18n';
import { Component as Trial } from '@/pages/forensics/ForensicsPage';
import { ForensicChapter } from '@/pages/forensics/ForensicChapter';
import { createInitialWorkbenchState } from '@/modules/workbench/state';
import { CASE_001_CONTENT_PACK as pack } from '@/content/case001';

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});
const button = (name: string | RegExp) => screen.getByRole('button', { name });
const click = (...names: (string | RegExp)[]) =>
  names.forEach((name) => fireEvent.click(button(name)));

it('does not substitute trial progress for the host session', () => {
  const state = createInitialWorkbenchState(pack),
    onChange = vi.fn(),
    onExit = vi.fn();
  render(
    <I18nProvider>
      <ForensicChapter state={state} onChange={onChange} onExit={onExit} />
    </I18nProvider>,
  );
  expect(screen.queryByText(/测试起点|认罪|Daniel|Robin/)).toBeNull();
  click('返回前段');
  expect(onExit).toHaveBeenCalledOnce();
  expect(onChange).not.toHaveBeenCalled();
});

it.each([false, true])(
  'keeps the investigation when filing early, confession=%s',
  (confession) => {
    vi.spyOn(window, 'scrollTo').mockImplementation(() => {});
    render(
      <I18nProvider>
        <Trial />
      </I18nProvider>,
    );
    expect(button('重建时间线')).toBeDisabled();
    expect(screen.queryByText(/认罪|未执行/)).toBeNull();
    click(/Daniel Reed/);
    if (confession) {
      click('访谈 Daniel', '玻璃的维修排期', '离职与遗嘱', '修改草案', /追问权益/);
      expect(screen.getByRole('status')).toHaveTextContent('未生效');
      click('现行遗嘱', /追问权益/);
      expect(screen.getByText(/我认罪/)).toBeVisible();
      expect(screen.queryByText(/未执行/)).toBeNull();
      click('你怎么能确定？', '离席查证');
    } else click('重建时间线');
    const rows = [/心率/, /查看办公室/, /受理危险/, /事故告警/, /Robin 进入/];
    rows.forEach((row, i) => click(row, '时间位置 ' + (i + 1)));
    for (const row of [/争斗/, /已开始执行/]) click(row, /待核假说/);
    click('核验时间线');
    expect(screen.getByRole('status')).toHaveTextContent('时间依据');
    fireEvent.change(screen.getByLabelText('死亡区间依据'), { target: { value: 'v2' } });
    fireEvent.change(screen.getByLabelText('到访依据'), {
      target: { value: 'elevator' },
    });
    click('核验时间线', '请求回执', /追踪同号/);
    const query = screen.getByRole('searchbox') as HTMLInputElement;
    const id = query.value;
    expect(id).not.toBe('');
    click('按假说结案', '签署报告');
    if (confession) {
      expect(screen.getByText(/END-C/)).toBeVisible();
      click('回到提交前');
    } else {
      expect(screen.getByRole('alert')).toHaveTextContent('材料不足');
      click('继续调查');
    }
    click('English');
    expect(screen.getByRole('searchbox')).toHaveValue(id);
    click('中文', '受理记录', /提取终态/);
    expect(screen.getByRole('status')).toHaveTextContent('写入方');
    click('终态记录', /提取终态/);
    expect(screen.queryByText(/无延迟执行/)).toBeNull();
    click(/检索后续执行/, '上报进程', /从告警回溯/, '20:51', '20:52');
    expect(screen.getByRole('status')).toHaveTextContent('起点太晚');
    click(
      '任务启动',
      /提取启动/,
      '20:49',
      '20:52',
      '指标波动',
      /与活体反应/,
      '残骸分析',
      /核对伤情/,
    );
    expect(screen.queryByRole('button', { name: '重建因果链' })).toBeNull();
    click('签收记录', /核对故障/, '重建因果链', /已受理/, '复演经过');
    expect(screen.getByRole('status')).toHaveTextContent('未执行');
    click(
      /已受理/,
      /药物相关/,
      /自动任务取得/,
      /组件电气/,
      /致命损伤/,
      '复演经过',
      /事前知悉/,
    );
    expect(screen.getByRole('status')).toHaveTextContent('签名');
    click(confession ? /是我杀/ : /触发了现场事故告警/, '修正死因', '签署报告');
    expect(screen.getByText(/END-D/)).toBeVisible();
    expect(screen.getByText(confession ? /真诚认罪/ : /未开展/)).toBeVisible();
  },
  15000,
);

it('returns early submissions to the original provider without synthesizing later chapters', () => {
  const { nextState } = evaluateCaseTriggerCitations(
    pack,
    createInitialCaseProgress(pack),
    [
      { itemId: 'E03-C', versionId: 'v1' },
      { itemId: 'E04-B', versionId: 'v1' },
    ],
  );
  function Host() {
    const { state, setState } = useWorkbenchSession();
    return (
      <>
        <output data-testid="host">
          {state.progress.resolvedTriggerIds.join(',')} /{' '}
          {state.closingReport.historySequence}
        </output>
        <ForensicChapter state={state} onChange={setState} onExit={() => {}} />
      </>
    );
  }
  render(
    <I18nProvider>
      <WorkbenchProvider initialProgress={nextState}>
        <Host />
      </WorkbenchProvider>
    </I18nProvider>,
  );
  expect(screen.queryByText(/测试起点|认罪|Daniel/)).toBeNull();
  click('查看待查线索与结案', /Robin 隐瞒/, '签署报告');
  expect(screen.getByText(/END-A/)).toBeVisible();
  click('回到提交前');
  expect(screen.getByTestId('host')).toHaveTextContent('T02 / 1');
  expect(screen.getByText('还需前段调查材料')).toBeVisible();
});
