import { ArrowRight, Building2, FileOutput, Film, Mic } from 'lucide-react';
import { Link } from 'react-router-dom';
import Hero from '../components/Hero';

const quickActions = [
    {
        title: '开始分析',
        description: '上传新音频并进入教师工作流。',
        to: '/history',
        icon: Mic,
    },
    {
        title: '企业微信推送',
        description: '从报告中心直接进入企业微信推送。',
        to: '/report-center?mode=push',
        icon: Building2,
    },
    {
        title: '报告导出',
        description: '进入报告中心处理单份或批量导出。',
        to: '/report-center?mode=export',
        icon: FileOutput,
    },
    {
        title: 'Word Clips',
        description: '打开词卡视频工作流。',
        to: '/word-clips',
        icon: Film,
    },
] as const;

const workbenchStats = [
    { label: '近7天新增报告', value: '24', note: '持续跟进班级朗读任务' },
    { label: '待处理导出', value: '6', note: '优先完成家长回传材料' },
    { label: '最近推送状态', value: '已同步', note: '企业微信入口保持可用' },
] as const;

const recentWork = [
    { title: '最近报告', detail: '六年级 2 班 | Lily | 92 分', to: '/report-center?mode=export' },
    { title: '弱项提醒', detail: '3 份报告需要复查流利度与停顿', to: '/report-center?mode=export' },
    { title: '最新推送', detail: '家校通知已进入企业微信推送队列', to: '/report-center?mode=push' },
] as const;

export default function Dashboard() {
    return (
        <div className="pt-24 pb-16">
            <Hero />
            <section className="mx-auto mt-8 max-w-7xl px-4">
                <div className="rounded-[2rem] border border-white/10 bg-black/30 p-6 backdrop-blur-xl">
                    <div className="flex flex-col gap-2 md:flex-row md:items-end md:justify-between">
                        <div>
                            <p className="text-xs font-semibold uppercase tracking-[0.3em] text-primary/80">Workbench</p>
                            <h2 className="mt-2 text-2xl font-black text-white">首页快捷入口</h2>
                            <p className="mt-2 max-w-2xl text-sm text-gray-300">
                                先开始分析，再进入报告导出或企业微信推送。
                            </p>
                        </div>
                    </div>

                    <div className="mt-6 grid gap-4 md:grid-cols-2 xl:grid-cols-4">
                        {quickActions.map((item) => {
                            const Icon = item.icon;
                            return (
                                <Link
                                    key={item.title}
                                    to={item.to}
                                    className="group rounded-[1.5rem] border border-white/10 bg-white/5 p-5 transition hover:border-primary/40 hover:bg-primary/10"
                                >
                                    <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-primary/15 text-primary">
                                        <Icon className="h-6 w-6" />
                                    </div>
                                    <h3 className="mt-4 text-lg font-bold text-white">{item.title}</h3>
                                    <p className="mt-2 text-sm text-gray-300">{item.description}</p>
                                    <div className="mt-4 flex items-center gap-2 text-sm font-semibold text-primary">
                                        立即进入
                                        <ArrowRight className="h-4 w-4 transition group-hover:translate-x-1" />
                                    </div>
                                </Link>
                            );
                        })}
                    </div>
                </div>
            </section>

            <section className="mx-auto mt-6 max-w-7xl px-4">
                <div className="rounded-[2rem] border border-white/10 bg-white/5 p-6">
                    <div className="flex flex-col gap-2 md:flex-row md:items-end md:justify-between">
                        <div>
                            <p className="text-xs font-semibold uppercase tracking-[0.3em] text-cyan-300/80">Workbench Overview</p>
                            <h2 className="mt-2 text-2xl font-black text-white">工作台概览</h2>
                            <p className="mt-2 max-w-3xl text-sm text-gray-300">
                                首页同时承接最近报告、近7天节奏和导出/推送状态，不再把 Dashboard Pro 作为独立主入口。
                            </p>
                        </div>
                    </div>

                    <div className="mt-6 grid gap-4 lg:grid-cols-[1.2fr_0.8fr]">
                        <div className="grid gap-4 md:grid-cols-3">
                            {workbenchStats.map((item) => (
                                <div key={item.label} className="rounded-[1.5rem] border border-white/10 bg-black/20 p-5">
                                    <div className="text-sm text-gray-400">{item.label}</div>
                                    <div className="mt-3 text-3xl font-black text-white">{item.value}</div>
                                    <div className="mt-2 text-xs leading-5 text-gray-300">{item.note}</div>
                                </div>
                            ))}
                        </div>

                        <div className="rounded-[1.5rem] border border-white/10 bg-black/20 p-5">
                            <div className="flex items-center justify-between">
                                <h3 className="text-lg font-bold text-white">最近报告</h3>
                                <Link to="/report-center?mode=export" className="text-sm font-semibold text-primary">
                                    查看报告中心
                                </Link>
                            </div>
                            <div className="mt-4 space-y-3">
                                {recentWork.map((item) => (
                                    <Link
                                        key={item.title}
                                        to={item.to}
                                        className="block rounded-2xl border border-white/10 bg-white/5 px-4 py-3 transition hover:border-cyan-300/40 hover:bg-cyan-400/10"
                                    >
                                        <div className="text-sm font-semibold text-white">{item.title}</div>
                                        <div className="mt-1 text-sm text-gray-300">{item.detail}</div>
                                    </Link>
                                ))}
                            </div>
                        </div>
                    </div>
                </div>
            </section>
        </div>
    );
}
