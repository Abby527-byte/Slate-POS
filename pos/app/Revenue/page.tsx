"use client"

import "./Rev.css";
import Sider from '../Sider/page';
import Header from "../Header/page";
import dayjs from 'dayjs';
import { DownloadOutlined, FileTextOutlined, FilePdfOutlined, LineChartOutlined } from "@ant-design/icons";
import { Sora } from 'next/font/google';
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { ConfigProvider, message, App, DatePicker, Space, Button, Modal } from "antd";
import { useTheme } from "../components/ThemeProvider";
import jsPDF from 'jspdf';
import { applyPlugin, autoTable } from 'jspdf-autotable';

applyPlugin(jsPDF);

const API_URL = 'http://localhost:5000';

const getImageUrl = (imagePath: string | null | undefined) => {
    if (!imagePath) return null;
    if (
        imagePath.startsWith('http://') ||
        imagePath.startsWith('https://') ||
        imagePath.startsWith('data:') ||
        imagePath.startsWith('blob:')
    ) {
        return imagePath;
    }
    return `${API_URL}${imagePath.startsWith('/') ? '' : '/'}${imagePath}`;
};

export default function MENU() {
    return (
        <App>
            <TheMenu />
        </App>
    );
}

const sora = Sora({
    subsets: ['latin'],
    weight: ['100', '200', '300', '400', '500', '600', '700', '800'],
    variable: '--font-sora',
});

function TheMenu() {
    const { theme } = useTheme();
    const isLight = theme === "light";

    dayjs.locale('en');

    interface OrderItem {
        name: string;
        qty?: number;
        quantity?: number;
        price?: number;
        category?: string;
    }

    interface Order {
        id: number;
        items: string | any[];
        status: string;
        total: number;
        created_at: string;
        customer_name: string;
        notes: string;
    }

    const [username, setUsername] = useState("Guest");
    const [loading, setLoading] = useState(false);
    const [menus, setMenus] = useState<any[]>([]);
    const [orders, setOrders] = useState<Order[]>([]);
    const [selectedDate, setSelectedDate] = useState<Date>(new Date());
    const selectedDayjs = useMemo(() => dayjs(selectedDate), [selectedDate]);
    const [tooltip, setTooltip] = useState<{ x: number; y: number; label: string; value: number; visible: boolean } | null>(null);
    const [downloadModalOpen, setDownloadModalOpen] = useState(false);
    const [scrollLeft, setScrollLeft] = useState(0);
    const chartContainerRef = useRef<HTMLDivElement>(null);
    const chartContainerRefMb = useRef<HTMLDivElement>(null);
    const svgRef = useRef<SVGSVGElement>(null);
    const tooltipElRef = useRef<HTMLDivElement | null>(null);
    const [tooltipSize, setTooltipSize] = useState({ width: 130, height: 52 });
    const [headerSearchQuery, setHeaderSearchQuery] = useState("");
    const [mobileSearchQuery, setMobileSearchQuery] = useState("");
    const [chartView, setChartView] = useState<'day' | 'month' | 'year'>('day');

    const [currentTime, setCurrentTime] = useState(new Date());

    const formatTime = (date: Date) => {
        const hours = date.getHours().toString().padStart(2, '0');
        const minutes = date.getMinutes().toString().padStart(2, '0');
        const seconds = date.getSeconds().toString().padStart(2, '0');
        return `${hours}:${minutes}:${seconds} WIB`;
    };

    useEffect(() => {
        const interval = setInterval(() => {
            setCurrentTime(new Date());
        }, 1000);
        return () => clearInterval(interval);
    }, []);

    useEffect(() => {
        fetchOrders();
    }, []);

    const fetchOrders = async () => {
        try {
            setLoading(true);
            const token = localStorage.getItem('token');
            const response = await fetch('http://localhost:5000/api/orders', {
                headers: {
                    'Authorization': `Bearer ${token}`,
                    'Content-Type': 'application/json'
                }
            });
            if (!response.ok) throw new Error('Failed to fetch orders');
            const data = await response.json();
            setOrders(data.orders || data);
        } catch (error) {
            message.error('Failed to fetch orders');
            console.error(error);
        } finally {
            setLoading(false);
        }
    };

    const completedOrders = orders.filter((order) => order.status === 'selesai');

    const allTimeStats = {
        omset: completedOrders.reduce((sum, order) => sum + order.total, 0),
        orders: completedOrders.length,
    };

    const chartData = useMemo(() => {
        const data: { label: string; value: number }[] = [];
        const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

        if (chartView === 'day') {
            const daysInMonth = selectedDayjs.daysInMonth();
            const weeksInMonth = Math.ceil(daysInMonth / 7);
            const weekMap = new Map<number, number>();
            for (let w = 1; w <= weeksInMonth; w++) weekMap.set(w, 0);
            for (const order of completedOrders) {
                const orderDate = dayjs(order.created_at);
                if (orderDate.format('YYYY-MM') === selectedDayjs.format('YYYY-MM')) {
                    const d = orderDate.date();
                    const w = Math.ceil(d / 7);
                    weekMap.set(w, (weekMap.get(w) || 0) + order.total);
                }
            }
            for (let w = 1; w <= weeksInMonth; w++) {
                const startDay = (w - 1) * 7 + 1;
                const endDay = Math.min(w * 7, daysInMonth);
                data.push({ label: `${startDay}-${endDay}`, value: weekMap.get(w) || 0 });
            }
        } else if (chartView === 'month') {
            const monthMap = new Map<number, number>();
            for (let m = 1; m <= 12; m++) monthMap.set(m, 0);
            for (const order of completedOrders) {
                const orderDate = dayjs(order.created_at);
                if (orderDate.year() === selectedDayjs.year()) {
                    const m = orderDate.month() + 1;
                    monthMap.set(m, (monthMap.get(m) || 0) + order.total);
                }
            }
            for (let m = 1; m <= 12; m++) {
                data.push({ label: monthNames[m - 1], value: monthMap.get(m) || 0 });
            }
        } else {
            const years = new Set<number>();
            const startYear = 2026;
            const currentYear = dayjs().year();
            for (let y = startYear; y <= currentYear; y++) years.add(y);
            for (const order of completedOrders) {
                const orderDate = dayjs(order.created_at);
                years.add(orderDate.year());
            }
            const sortedYears = Array.from(years).sort((a, b) => a - b);
            const yearMap = new Map<number, number>();
            for (const y of sortedYears) yearMap.set(y, 0);
            for (const order of completedOrders) {
                const orderDate = dayjs(order.created_at);
                const y = orderDate.year();
                yearMap.set(y, (yearMap.get(y) || 0) + order.total);
            }
            for (const y of sortedYears) {
                data.push({ label: `Year ${y}`, value: yearMap.get(y) || 0 });
            }
        }

        return data;
    }, [orders, selectedDayjs, chartView]);

    const maxValue = chartData.reduce((max, d) => Math.max(max, d.value), 0);
    const CHART_MAX_VALUE = 100000;
    const chartMaxValue = Math.max(CHART_MAX_VALUE, maxValue);
    const peakItem = chartData.find(d => d.value === maxValue);
    const chartTotal = chartData.reduce((sum, d) => sum + d.value, 0);
    const peakContribution = chartTotal > 0 ? ((maxValue / chartTotal) * 100) : 0;

    const CHART_VIEW_WIDTH = 1000;
    const PLOT_LEFT = 50;
    const PLOT_RIGHT = 900;
    const svgWidth = Math.max(1000, chartData.length * 60);
    const getX = (i: number, count: number = chartData.length) =>
        count === 1 ? 500 : PLOT_LEFT + (i / (count - 1)) * (PLOT_RIGHT - PLOT_LEFT);

    const tooltipElCallback = (el: HTMLDivElement | null) => {
        if (el && el.offsetWidth > 0) {
            tooltipElRef.current = el;
        }
    };

    useLayoutEffect(() => {
        if (!tooltip?.visible) return;
        const el = tooltipElRef.current;
        if (!el) return;
        const w = el.offsetWidth;
        const h = el.offsetHeight;
        if (w > 0 && h > 0 && (w !== tooltipSize.width || h !== tooltipSize.height)) {
            setTooltipSize({ width: w, height: h });
        }
    }, [tooltip, tooltipSize]);

    let tooltipLeft = 0;
    let tooltipTop = 0;
    if (tooltip?.visible) {
        const container =
            chartContainerRef.current && chartContainerRef.current.clientWidth > 0
                ? chartContainerRef.current
                : chartContainerRefMb.current && chartContainerRefMb.current.clientWidth > 0
                    ? chartContainerRefMb.current
                    : chartContainerRef.current || chartContainerRefMb.current;
        const sl = container ? container.scrollLeft : 0;
        const cw = container && container.clientWidth > 0 ? container.clientWidth : 1000;
        const ch = container && container.clientHeight > 0 ? container.clientHeight : 400;
        const sx = svgWidth / CHART_VIEW_WIDTH;
        const sy = ch / 400;
        const gap = 14;
        const pad = 8;
        const tw = tooltipSize.width;
        const th = tooltipSize.height;
        const px = tooltip.x * sx - sl;
        const py = tooltip.y * sy;

        const fitsRight = px + gap + tw <= cw - pad;
        const fitsLeft = px - gap - tw >= pad;
        const fitsAbove = py - gap - th >= pad;

        if (!fitsAbove) {
            tooltipLeft = fitsRight ? px + gap : fitsLeft ? px - gap - tw : px - tw / 2;
            tooltipTop = py - th / 2;
        } else if (!fitsRight) {
            tooltipLeft = px - gap - tw;
            tooltipTop = py - gap - th;
        } else {
            tooltipLeft = px + gap;
            tooltipTop = py - gap - th;
        }

        tooltipLeft = Math.min(Math.max(pad, tooltipLeft), Math.max(pad, cw - tw - pad));
        tooltipTop = Math.min(Math.max(pad, tooltipTop), Math.max(pad, ch - th - pad));
    }

    const getThemeColor = () => {
        return isLight ? "#10b981" : "#3fe56c";
    };

    const formatCurrency = (val: number) => {
        return new Intl.NumberFormat('en-US', { minimumFractionDigits: 0, maximumFractionDigits: 0 }).format(val);
    };

    const generateLinePath = () => {
        if (chartData.length === 0) return '';
        if (chartData.length === 1) {
            const d = chartData[0];
            const x = 500;
            const y = chartMaxValue > 0 ? 360 - (d.value / chartMaxValue) * 280 : 360;
            return `M${x},${y}`;
        }
        const points = chartData.map((d, i) => {
            const x = getX(i);
            const y = 360 - (chartMaxValue > 0 ? (d.value / chartMaxValue) * 280 : 0);
            return { x, y };
        });
        let path = `M${points[0].x},${points[0].y}`;
        for (let i = 1; i < points.length; i++) {
            const cp1x = points[i - 1].x + (points[i].x - points[i - 1].x) * 0.3;
            const cp1y = points[i - 1].y;
            const cp2x = points[i].x - (points[i].x - points[i - 1].x) * 0.3;
            const cp2y = points[i].y;
            path += ` C${cp1x},${cp1y} ${cp2x},${cp2y} ${points[i].x},${points[i].y}`;
        }
        return path;
    };

    const generateAreaPath = () => {
        if (chartData.length === 0) return '';
        if (chartData.length === 1) {
            const d = chartData[0];
            const x = 500;
            const y = chartMaxValue > 0 ? 360 - (d.value / chartMaxValue) * 280 : 360;
            return `M${x},360 L${x},${y} L${x},360 Z`;
        }
        const points = chartData.map((d, i) => {
            const x = getX(i);
            const y = 360 - (chartMaxValue > 0 ? (d.value / chartMaxValue) * 280 : 0);
            return { x, y };
        });
        let path = `M${points[0].x},360 L${points[0].x},${points[0].y}`;
        for (let i = 1; i < points.length; i++) {
            const cp1x = points[i - 1].x + (points[i].x - points[i - 1].x) * 0.3;
            const cp1y = points[i - 1].y;
            const cp2x = points[i].x - (points[i].x - points[i - 1].x) * 0.3;
            const cp2y = points[i].y;
            path += ` C${cp1x},${cp1y} ${cp2x},${cp2y} ${points[i].x},${points[i].y}`;
        }
        path += ` L${points[points.length - 1].x},360 Z`;
        return path;
    };

    const exportReport = (format: 'csv' | 'pdf') => {
        const filtered = orders.filter((order) => order.status === 'selesai');
        const totalOmset = filtered.reduce((sum, o) => sum + o.total, 0);
        const totalOrders = filtered.length;

        // Group orders by month/year
        const monthMap = new Map<string, { omset: number; count: number; orders: Order[] }>();
        for (const order of filtered) {
            const d = dayjs(order.created_at);
            const key = `${d.month() + 1}/${d.year()}`;
            if (!monthMap.has(key)) {
                monthMap.set(key, { omset: 0, count: 0, orders: [] });
            }
            const m = monthMap.get(key)!;
            m.omset += order.total;
            m.count += 1;
            m.orders.push(order);
        }

        const sortedKeys = Array.from(monthMap.keys()).sort((a, b) => {
            const [ma, ya] = a.split('/').map(Number);
            const [mb, yb] = b.split('/').map(Number);
            return ya - yb || ma - mb;
        });

        const now = new Date().toLocaleString('id-ID');
        const filename = `LAPORAN_PENDAPATAN_${dayjs().format('YYYYMMDD_HHmm')}`;

        // Helper to parse items (string JSON or array)
        const parseItems = (order: Order): OrderItem[] => {
            const raw = order.items;
            if (!raw) return [];
            if (Array.isArray(raw)) return raw as OrderItem[];
            if (typeof raw === 'string') {
                try {
                    const parsed = JSON.parse(raw);
                    return Array.isArray(parsed) ? (parsed as OrderItem[]) : [];
                } catch {
                    return [];
                }
            }
            return [];
        };

        if (format === 'csv') {
            const rows: string[] = [];
            const escape = (v: string) => `"${String(v).replace(/"/g, '""')}"`;

            // ========== SECTION: HEADER ==========
            rows.push('LAPORAN PENDAPATAN');
            rows.push(`Tanggal Cetak:${now}`);
            rows.push('');

            // ========== SECTION 1: KESELURUHAN ==========
            rows.push('SECTION 1: KESELURUHAN');
            rows.push('Total Omset,Total Order');
            rows.push(`Omset: Rp ${totalOmset.toLocaleString('en-US')}`);
            rows.push(`Orders: ${totalOrders}`)
            rows.push('');

            // ========== SECTION 2: RINGKASAN PER BULAN ==========
            rows.push('SECTION 2: RINGKASAN PER BULAN');
            for (const key of sortedKeys) {
                const [m, y] = key.split('/').map(Number);
                const data = monthMap.get(key)!;
                rows.push(`Bulan: ${m}, Tahun: ${y}, Total: Rp ${data.omset.toLocaleString('en-US')}, Orders: ${data.count}`);
            }
            rows.push('');

            // ========== SECTION 3: DETAIL TRANSAKSI PER BULAN ==========
            rows.push('SECTION 3: DETAIL TRANSAKSI PER BULAN');

            let grandTotal = 0;
            let grandOrderCount = 0;

            for (const key of sortedKeys) {
                const [m, y] = key.split('/').map(Number);
                const data = monthMap.get(key)!;
                const monthOrders = data.orders.sort((a, b) => dayjs(a.created_at).valueOf() - dayjs(b.created_at).valueOf());

                // Month header
                rows.push(`DETAIL BULAN ${m} TAHUN ${y}`);
                rows.push('No,ID Order,Waktu Transaksi,Customer,Item,Qty,Harga Item,Subtotal,Kategori,Catatan,Status');

                let monthSubtotal = 0;
                let monthOrderCount = 0;
                let no = 1;

                for (const order of monthOrders) {
                    const orderDate = dayjs(order.created_at);
                    const waktu = orderDate.format('DD/MM/YYYY HH:mm');
                    const customer = escape(order.customer_name || '-');
                    const notes = escape(order.notes || '-');
                    const status = escape(order.status);
                    const items = parseItems(order);

                    let orderItemTotal = 0;

                    if (items.length === 0) {
                        // Order without items
                        orderItemTotal = order.total;
                        monthSubtotal += order.total;
                        monthOrderCount += 1;
                        grandTotal += order.total;
                        grandOrderCount += 1;
                        rows.push(`${no},${order.id},${waktu},${customer},(Tidak ada item),0,Rp ${orderItemTotal.toLocaleString('en-US')},Rp ${orderItemTotal.toLocaleString('en-US')},-,${notes},${status}`);
                        no++;
                    } else {
                        for (const item of items) {
                            const itemName = escape(item.name || '-');
                            const itemQty = item.quantity ?? item.qty ?? 0;
                            const itemPrice = item.price ?? 0;
                            const itemCategory = escape(item.category || '-');
                            const itemSubtotal = itemQty * itemPrice;
                            orderItemTotal += itemSubtotal;

                            rows.push(`No: ${no},    Time: ${waktu},     Name:${customer},     Item-Name: ${itemName},      Total-Item: ${itemQty},   Rp ${itemPrice.toLocaleString('en-US')},Rp ${itemSubtotal.toLocaleString('en-US')},${itemCategory},${notes}`);
                            no++;
                        }
                    }

                    monthSubtotal += orderItemTotal;
                    monthOrderCount += 1;
                    grandTotal += orderItemTotal;
                    grandOrderCount += 1;

                }

                // Month subtotal
                rows.push(`SUBTOTAL BULAN ${m}, TAHUN ${y},,,Rp ${monthSubtotal.toLocaleString('en-US')}`);
                rows.push('');
            }

            const csvContent = rows.join('\n');
            const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
            const url = URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = url;
            a.download = `${filename}.csv`;
            a.click();
            URL.revokeObjectURL(url);
        } else {
            try {
                // PDF
                const doc: any = new jsPDF();
                const pageWidth = doc.internal.pageSize.getWidth();

                // Header (bold title at top)
                doc.setFontSize(20);
                doc.setFont(undefined, 'bold');
                doc.text('LAPORAN PENDAPATAN', pageWidth / 2, 20, { align: 'center' });

                doc.setFontSize(11);
                doc.setFont(undefined, 'normal');
                doc.text(`Tanggal Cetak: ${now}`, pageWidth / 2, 30, { align: 'center' });

                // Section 1: Summary
                doc.setFontSize(14);
                doc.setFont(undefined, 'bold');
                doc.text('RINGKASAN KESELURUHAN', 20, 45);
                doc.setFontSize(11);
                doc.setFont(undefined, 'normal');
                doc.text(`Total Omset: Rp ${totalOmset.toLocaleString('en-US')}`, 20, 55);
                doc.text(`Total Order: ${totalOrders}`, 20, 65);

                // Section 2: Monthly summary table
                let cursorY = 80;
                doc.setFontSize(14);
                doc.setFont(undefined, 'bold');
                doc.text('RINGKASAN PER BULAN', 20, cursorY);
                cursorY += 10;

                const monthlyData = sortedKeys.map(key => {
                    const [m, y] = key.split('/').map(Number);
                    const data = monthMap.get(key)!;
                    return [`${m}/${y}`, data.count.toString(), `Rp ${data.omset.toLocaleString('en-US')}`];
                });

                autoTable(doc, {
                    startY: cursorY,
                    head: [['Bulan/Tahun', 'Jumlah Order', 'Total Omset']],
                    body: monthlyData,
                    theme: 'grid',
                    headStyles: { fillColor: [46, 194, 90], textColor: [0, 0, 0], fontStyle: 'bold' },
                    margin: { left: 20 },
                });

                cursorY = doc.lastAutoTable.finalY + 15;

                // Section 3: Detail per month
                doc.setFontSize(14);
                doc.setFont(undefined, 'bold');
                doc.text('DETAIL TRANSAKSI PER BULAN', 20, cursorY);
                cursorY += 10;

                let grandTotalAll = 0;
                let grandOrderCountAll = 0;

                for (const key of sortedKeys) {
                    const [m, y] = key.split('/').map(Number);
                    const data = monthMap.get(key)!;
                    const monthOrders = data.orders.sort((a, b) => dayjs(a.created_at).valueOf() - dayjs(b.created_at).valueOf());

                    // Month header
                    doc.setFontSize(12);
                    doc.setFont(undefined, 'bold');
                    doc.text(`BULAN ${m} TAHUN ${y}`, 20, cursorY);
                    cursorY += 8;

                    const detailData = [];
                    let monthSubtotal = 0;
                    let monthOrderCount = 0;
                    let no = 1;

                    for (const order of monthOrders) {
                        const orderDate = dayjs(order.created_at);
                        const waktu = orderDate.format('DD/MM/YYYY HH:mm');
                        const customer = order.customer_name || '-';
                        const notes = order.notes || '-';
                        const status = order.status;
                        const items = parseItems(order);

                        let orderItemTotal = 0;

                        if (items.length === 0) {
                            orderItemTotal = order.total;
                            monthSubtotal += order.total;
                            monthOrderCount += 1;
                            grandTotalAll += order.total;
                            grandOrderCountAll += 1;
                            detailData.push([no.toString(), order.id.toString(), waktu, customer, '(Tidak ada item)', '0', `Rp ${orderItemTotal.toLocaleString('en-US')}`, '-', notes, status]);
                            no++;
                        } else {
                            for (const item of items) {
                                const itemName = item.name || '-';
                                const itemQty = item.quantity ?? item.qty ?? 0;
                                const itemPrice = item.price ?? 0;
                                const itemCategory = item.category || '-';
                                const itemSubtotal = itemQty * itemPrice;
                                orderItemTotal += itemSubtotal;

                                detailData.push([no.toString(), '', waktu, customer, itemName, itemQty.toString(), `Rp ${itemPrice.toLocaleString('en-US')}`, `Rp ${itemSubtotal.toLocaleString('en-US')}`, itemCategory, notes]);
                                no++;
                            }
                        }

                        monthSubtotal += orderItemTotal;
                        monthOrderCount += 1;
                        grandTotalAll += orderItemTotal;
                        grandOrderCountAll += 1;

                        detailData.push(['', '', '', `SUBTOTAL ORDER #${order.id}`, '', '', `Rp ${orderItemTotal.toLocaleString('en-US')}`, '', '', '']);
                    }

                    monthSubtotal = Math.round(monthSubtotal * 100) / 100;
                    detailData.push(['', '', '', `SUBTOTAL BULAN ${m} TAHUN ${y}`, '', '', `Rp ${monthSubtotal.toLocaleString('en-US')}`, '', '', '']);

                    autoTable(doc, {
                        startY: cursorY,
                        head: [['No', 'ID Order', 'Waktu', 'Customer', 'Item', 'Qty', 'Harga Item', 'Subtotal', 'Kategori', 'Catatan']],
                        body: detailData,
                        theme: 'striped',
                        headStyles: { fillColor: [46, 194, 90], textColor: [0, 0, 0], fontStyle: 'bold', fontSize: 8 },
                        bodyStyles: { fontSize: 7 },
                        margin: { left: 20 },
                        columnStyles: {
                            0: { cellWidth: 10 },
                            1: { cellWidth: 15 },
                            2: { cellWidth: 20 },
                            3: { cellWidth: 25 },
                            4: { cellWidth: 25 },
                            5: { cellWidth: 10 },
                            6: { cellWidth: 20 },
                            7: { cellWidth: 20 },
                            8: { cellWidth: 15 },
                            9: { cellWidth: 20 },
                        },
                    });

                    cursorY = doc.lastAutoTable.finalY + 10;
                }

                // Grand total
                doc.setFontSize(12);
                doc.setFont(undefined, 'bold');
                doc.text(`GRAND TOTAL: Rp ${grandTotalAll.toLocaleString('en-US')} | Total Order: ${grandOrderCountAll}`, 20, cursorY + 5);

                doc.save(`${filename}.pdf`);
            } catch (err) {
                console.error('PDF export error:', err);
                message.error('Gagal unduh PDF: ' + (err instanceof Error ? err.message : String(err)));
            }
        }

        setDownloadModalOpen(false);
    };


    return (
        <ConfigProvider
            theme={{
                components: {
                    Modal: {
                        contentBg: isLight ? "#ffffff" : "#141414",
                        colorText: isLight ? "#1f2937" : "white",
                    },
                    Form: {
                        labelColor: isLight ? "#1f2937" : "white",
                    },
                    Input: {
                        colorBgContainer: isLight ? "#ffffff" : "#1D1D1D",
                        colorText: isLight ? "#1f2937" : "white",
                        colorBorder: isLight ? "#d1d5db" : "#262626",
                        colorTextPlaceholder: isLight ? "#6b7280" : "#9CA3AF",
                    },
                },
            }}
        >
            <section className={sora.variable}>

                <div className="All-Dashboard-Section">
                    <div className="Sider-Desktop-Wrap">
                        <Sider />
                    </div>

                    <div className="All-Content-Dash">
                        <Header />

                        <section className="The-Section-Rev">

                            <div className="The-Container-Rev">

                                <div className="The-All-In-Container-Rev">


                                    <div className="The-All-Div-Top-Rev">
                                        <div className="Div-Top-Text-Rev">
                                            <div className="The-Title-Text-Rev">REVENUE STATISTICS</div>
                                            <div className="The-Desc-Text-Rev">Revenue report, trend calculations by day/month/year</div>
                                        </div>


                                        <Button className="The-Button-Download-Rev" onClick={() => setDownloadModalOpen(true)}>
                                            <div className="The-Div-Button-rev">
                                                <div><DownloadOutlined /></div>
                                                <div>DOWNLOAD REPORT (CSV/PDF)</div>
                                            </div>
                                        </Button>

                                    </div>




                                    <div className="All-Div-Box-Rev">


                                        <div className="The-Div-Text-Box-Rev">
                                            <div className="The-Box-Title-Text-Rev">Total turnover amount</div>
                                            <div className="The-Price-Rev">Rp {allTimeStats.omset.toLocaleString('en-US')}</div>
                                            <div className="The-Div-Cir-Box-Rev">
                                                <div className="The-Cir-Rev"></div>
                                                <div className="The-Desc-Box-Rev">Recorded for all turnover</div>
                                            </div>
                                        </div>



                                        <div className="The-Div-Text-Box-Rev">
                                            <div className="The-Box-Title-Text-Rev">Total Order</div>
                                            <div className="The-Price-Rev">{allTimeStats.orders}</div>
                                            <div className="The-Div-Cir-Box-Rev">
                                                <div className="The-Cir-Rev"></div>
                                                <div className="The-Desc-Box-Rev">Recorded for all orders</div>
                                            </div>
                                        </div>




                                    </div>


                                    {/* CHART SECTION */}
                                    <div className="The-Chart-Section-Rev">
                                        <div className="The-Chart-Header-Rev">
                                            <div className="The-Chart-Title-Rev">
                                                Revenue Curve & Transaction Density
                                            </div>
                                            <div className="The-Chart-Controls-Rev">
                                                <Space>
                                                    <input
                                                        type="date"
                                                        value={selectedDate.toISOString().split('T')[0]}
                                                        onChange={(e) => {
                                                            if (e.target.value) setSelectedDate(new Date(e.target.value));
                                                        }}
                                                        placeholder="Select date"
                                                        className="The-Chart-DatePicker-Rev"
                                                    />
                                                    <div className="The-Chart-Tabs-Rev">
                                                        <div
                                                            className={`The-Chart-Tab-Rev ${chartView === 'day' ? 'active' : ''}`}
                                                            onClick={() => setChartView('day')}
                                                        >
                                                            Day
                                                        </div>
                                                        <div
                                                            className={`The-Chart-Tab-Rev ${chartView === 'month' ? 'active' : ''}`}
                                                            onClick={() => setChartView('month')}
                                                        >
                                                            Month
                                                        </div>
                                                        <div
                                                            className={`The-Chart-Tab-Rev ${chartView === 'year' ? 'active' : ''}`}
                                                            onClick={() => setChartView('year')}
                                                        >
                                                            Year
                                                        </div>
                                                    </div>
                                                </Space>
                                            </div>
                                        </div>

                                        <div className="The-Chart-Canvas-Rev" ref={chartContainerRef} onScroll={(e) => setScrollLeft(e.currentTarget.scrollLeft)}>
                                            <svg ref={svgRef} className="The-Chart-Svg-Rev" viewBox="0 0 1000 400" width={svgWidth} height="100%" preserveAspectRatio="none">
                                                <defs>
                                                    <linearGradient id="gradientArea" x1="0" y1="0" x2="0" y2="1">
                                                        <stop offset="0%" stopColor={getThemeColor()} stopOpacity="0.35" />
                                                        <stop offset="100%" stopColor={getThemeColor()} stopOpacity="0" />
                                                    </linearGradient>
                                                </defs>

                                                {/* Grid lines */}
                                                {chartData.map((_, i) => (
                                                    <line
                                                        key={`grid-y-${i}`}
                                                        className="The-Chart-Grid-Rev"
                                                        x1={0}
                                                        y1={i * (400 / (chartData.length - 1))}
                                                        x2={1000}
                                                        y2={i * (400 / (chartData.length - 1))}
                                                    />
                                                ))}
                                                {Array.from({ length: 5 }).map((_, i) => (
                                                    <line
                                                        key={`grid-x-${i}`}
                                                        className="The-Chart-Grid-Rev"
                                                        x1={i * (1000 / 4)}
                                                        y1={0}
                                                        x2={i * (1000 / 4)}
                                                        y2={400}
                                                    />
                                                ))}

                                                {/* Bars */}
                                                {chartData.map((d, i) => {
                                                    const x = getX(i);
                                                    const barHeight = chartMaxValue > 0 ? (d.value / chartMaxValue) * 280 : 0;
                                                    const barWidth =
                                                        chartData.length === 1 ? 200 : (PLOT_RIGHT - PLOT_LEFT) / chartData.length * 0.5;
                                                    return (
                                                        <rect
                                                            key={`bar-${i}`}
                                                            className="The-Chart-Bars-Rev"
                                                            x={x - barWidth / 2}
                                                            y={400 - barHeight - 40}
                                                            width={barWidth}
                                                            height={barHeight}
                                                            rx={2}
                                                        />
                                                    );
                                                })}

                                                {/* Line path */}
                                                <path
                                                    className="The-Chart-Line-Rev"
                                                    d={generateLinePath()}
                                                    fill="none"
                                                />

                                                {/* Area fill */}
                                                <path
                                                    className="The-Chart-Area-Rev"
                                                    d={generateAreaPath()}
                                                />

                                                {/* Dots */}
                                                {chartData.map((d, i) => {
                                                    const x = getX(i);
                                                    const y = 360 - (chartMaxValue > 0 ? (d.value / chartMaxValue) * 280 : 0);
                                                    return (
                                                        <circle
                                                            key={`dot-${i}`}
                                                            className="The-Chart-Dot-Rev"
                                                            cx={x}
                                                            cy={y}
                                                            r={4}
                                                            onMouseEnter={(e) => {
                                                                e.stopPropagation();
                                                                setTooltip({
                                                                    x,
                                                                    y,
                                                                    label: d.label,
                                                                    value: d.value,
                                                                    visible: true,
                                                                });
                                                            }}
                                                            onMouseLeave={() => setTooltip(null)}
                                                            onClick={(e) => {
                                                                e.stopPropagation();
                                                                setTooltip({
                                                                    x,
                                                                    y,
                                                                    label: d.label,
                                                                    value: d.value,
                                                                    visible: true,
                                                                });
                                                            }}
                                                        />
                                                    );
                                                })}

                                                {/* X Axis labels */}
                                                {chartData.map((d, i) => {
                                                    const x = getX(i);
                                                    const showLabel = true;
                                                    if (!showLabel) return null;
                                                    return (
                                                        <text
                                                            key={`x-label-${i}`}
                                                            className="The-Chart-Axis-X-Rev"
                                                            x={x}
                                                            y={390}
                                                            textAnchor="middle"
                                                            fontSize="10"
                                                            fill="var(--text-muted)"
                                                        >
                                                            {d.label}
                                                        </text>
                                                    );
                                                })}

                                                {/* Y Axis labels */}
                                                {Array.from({ length: 5 }).map((_, i) => {
                                                    const val = (chartMaxValue * (4 - i)) / 4;
                                                    const y = 40 + i * 80;
                                                    return (
                                                        <text
                                                            key={`y-label-${i}`}
                                                            className="The-Chart-Axis-Y-Rev"
                                                            x={30}
                                                            y={y}
                                                            textAnchor="end"
                                                            fontSize="10"
                                                            fill="var(--text-muted)"
                                                        >
                                                            {formatCurrency(val)}
                                                        </text>
                                                    );
                                                })}

                                                {/* Axis lines */}
                                                <line className="The-Chart-Axis-Line-Rev" x1={PLOT_LEFT} y1={360} x2={PLOT_RIGHT} y2={360} />
                                                <line className="The-Chart-Axis-Line-Rev" x1={PLOT_LEFT} y1={40} x2={PLOT_LEFT} y2={360} />
                                            </svg>
                                            {tooltip && tooltip.visible && (
                                                <div
                                                    ref={tooltipElCallback}
                                                    className="The-Chart-Tooltip-Rev"
                                                    style={{
                                                        left: tooltipLeft,
                                                        top: tooltipTop,
                                                    }}
                                                >
                                                    <div className="The-Tooltip-Label-Rev">{tooltip.label}</div>
                                                    <div className="The-Tooltip-Value-Rev">
                                                        Rp {tooltip.value.toLocaleString('en-US')}
                                                    </div>
                                                </div>
                                            )}
                                        </div>

                                        {/* Peak info card */}
                                        <div className="The-Peak-Card-Rev">
                                            <div className="The-Peak-Label-Rev">
                                                <span></span>
                                                Peak {chartView === 'day' ? peakItem?.label : chartView === 'month' ? peakItem?.label : peakItem?.label}
                                            </div>
                                            <div className="The-Peak-Value-Rev">
                                                Rp {maxValue.toLocaleString('en-US')}
                                            </div>
                                            <div className="The-Peak-Sub-Rev">
                                                Contribution {peakContribution.toFixed(1)}% of {chartView === 'day' ? 'daily' : chartView === 'month' ? 'monthly' : 'yearly'} revenue
                                            </div>
                                        </div>

                                        <div className="The-Chart-Info-Rev">
                                            <div className="The-Chart-Dot-Legend-Rev"></div>
                                            <span>Cashier Transaction Volume / {chartView === 'day' ? 'Day' : chartView === 'month' ? 'Month' : 'Year'}</span>
                                            <span className="The-Chart-Dot-Legend-Rev" style={{ background: 'rgba(63, 229, 108, 0.3)' }}></span>
                                            <span>Revenue Trend</span>
                                        </div>
                                    </div>

                                </div>

                            </div>

                        </section>

                        {/* DOWNLOAD MODAL */}
                        <Modal
                            open={downloadModalOpen}
                            onCancel={() => setDownloadModalOpen(false)}
                            footer={null}
                            // width="40vw"
                            className="The-Rev-Modal"
                        >
                            <div className="The-Download-Modal-Rev">
                                <div className="The-Download-Modal-Title-Rev">Download Report</div>
                                <div className="The-Download-Modal-Desc-Rev">Select the file format you wish to download</div>
                                <div className="The-Download-Modal-Buttons-Rev">
                                    <Button
                                        className="The-Download-Modal-Btn-Rev"
                                        onClick={() => exportReport('csv')}
                                        icon={<FileTextOutlined />}
                                    >
                                        Download CSV
                                    </Button>
                                    <Button
                                        className="The-Download-Modal-Btn-Rev The-Download-Modal-Btn-Pdf-Rev"
                                        onClick={() => exportReport('pdf')}
                                        icon={<FilePdfOutlined />}
                                    >
                                        Download PDF
                                    </Button>
                                </div>
                            </div>
                        </Modal>
                    </div>
                </div>





                {/* MOBILE VERSION */}


                <section className={sora.variable}>


                    <section className="The-Section-Rev-Mb">


                        <Header />


                        <div className="The-Container-Rev-Mb">


                            <div className="The-All-In-Container-Rev-Mb">

                                <div className="Div-Top-Text-Rev-Mb">
                                    <div className="The-Title-Text-Rev-Mb">REVENUE STATISTICS</div>
                                    <div className="The-Desc-Text-Rev-Mb">Revenue report, trend calculations by day/month/year</div>
                                </div>






                                <div style={{ display: "flex", flexDirection: "column", gap: "2vw" }}>





                                    <div className="The-All-Div-Box-Rev-Mb">


                                        <div className="The-Div-Text-Box-Rev-Mb">
                                            <div className="The-Div-Top-Box-Rev-Mb">
                                                <div>
                                                    <div className="The-Box-Title-Text-Rev-Mb">Total All Turnover</div>
                                                    <div className="The-Price-Rev-Mb">Rp {allTimeStats.omset.toLocaleString('en-US')}</div>
                                                </div>

                                                <LineChartOutlined className="The-Chart-Icon-Rev-Mb" />


                                            </div>
                                            <div className="The-Div-Cir-Box-Rev-Mb">
                                                <div className="The-Cir-Rev-Mb"></div>
                                                <div className="The-Desc-Box-Rev-Mb"><span style={{ fontWeight: "bold" }}>{allTimeStats.orders}</span> Recorded for all turnover</div>
                                            </div>
                                        </div>


                                    </div>

                                    <div>
                                        <Button className="The-Button-Download-Rev-Mb" onClick={() => setDownloadModalOpen(true)}>
                                            <div className="The-Div-Button-rev-Mb">
                                                <div><DownloadOutlined /></div>
                                                <div>DOWNLOAD REPORT (CSV/PDF)</div>
                                            </div>
                                        </Button>
                                    </div>

                                    <div className="The-Chart-Section-Rev-Mb">
                                        <div className="The-Chart-Header-Rev-Mb">
                                            <div className="The-Chart-Title-Rev-Mb">
                                                Revenue Curve & Transaction Density
                                            </div>
                                            <div className="The-Chart-Controls-Rev-Mb">
                                                <div className="The-Chart-Tabs-Rev-Mb">
                                                    <div
                                                        className={`The-Chart-Tab-Rev-Mb ${chartView === 'day' ? 'active' : ''}`}
                                                        onClick={() => setChartView('day')}
                                                    >
                                                        Day
                                                    </div>
                                                    <div
                                                        className={`The-Chart-Tab-Rev-Mb ${chartView === 'month' ? 'active' : ''}`}
                                                        onClick={() => setChartView('month')}
                                                    >
                                                        Month
                                                    </div>
                                                    <div
                                                        className={`The-Chart-Tab-Rev-Mb ${chartView === 'year' ? 'active' : ''}`}
                                                        onClick={() => setChartView('year')}
                                                    >
                                                        Year
                                                    </div>
                                                </div>
                                            </div>
                                        </div>

                                        <div className="The-Chart-Canvas-Rev-Mb" ref={chartContainerRefMb} onScroll={(e) => setScrollLeft(e.currentTarget.scrollLeft)}>
                                            <svg ref={svgRef} className="The-Chart-Svg-Rev-Mb" viewBox="0 0 1000 400" width={svgWidth} height="100%" preserveAspectRatio="none">
                                                <defs>
                                                    <linearGradient id="gradientAreaMb" x1="0" y1="0" x2="0" y2="1">
                                                        <stop offset="0%" stopColor={getThemeColor()} stopOpacity="0.35" />
                                                        <stop offset="100%" stopColor={getThemeColor()} stopOpacity="0" />
                                                    </linearGradient>
                                                </defs>

                                                {/* Grid lines */}
                                                {chartData.map((_, i) => (
                                                    <line
                                                        key={`grid-y-mb-${i}`}
                                                        className="The-Chart-Grid-Rev-Mb"
                                                        x1={0}
                                                        y1={i * (400 / (chartData.length - 1))}
                                                        x2={1000}
                                                        y2={i * (400 / (chartData.length - 1))}
                                                    />
                                                ))}
                                                {Array.from({ length: 5 }).map((_, i) => (
                                                    <line
                                                        key={`grid-x-mb-${i}`}
                                                        className="The-Chart-Grid-Rev-Mb"
                                                        x1={i * (1000 / 4)}
                                                        y1={0}
                                                        x2={i * (1000 / 4)}
                                                        y2={400}
                                                    />
                                                ))}

                                                {/* Bars */}
                                                {chartData.map((d, i) => {
                                                    const x = getX(i);
                                                    const barHeight = chartMaxValue > 0 ? (d.value / chartMaxValue) * 280 : 0;
                                                    const barWidth =
                                                        chartData.length === 1 ? 200 : (PLOT_RIGHT - PLOT_LEFT) / chartData.length * 0.5;
                                                    return (
                                                        <rect
                                                            key={`bar-mb-${i}`}
                                                            className="The-Chart-Bars-Rev-Mb"
                                                            x={x - barWidth / 2}
                                                            y={400 - barHeight - 40}
                                                            width={barWidth}
                                                            height={barHeight}
                                                            rx={2}
                                                        />
                                                    );
                                                })}

                                                {/* Line path */}
                                                <path
                                                    className="The-Chart-Line-Rev-Mb"
                                                    d={generateLinePath()}
                                                    fill="none"
                                                />

                                                {/* Area fill */}
                                                <path
                                                    className="The-Chart-Area-Rev-Mb"
                                                    d={generateAreaPath()}
                                                />

                                                {/* Dots */}
                                                {chartData.map((d, i) => {
                                                    const x = getX(i);
                                                    const y = 360 - (chartMaxValue > 0 ? (d.value / chartMaxValue) * 280 : 0);
                                                    return (
                                                        <circle
                                                            key={`dot-mb-${i}`}
                                                            className="The-Chart-Dot-Rev-Mb"
                                                            cx={x}
                                                            cy={y}
                                                            r={4}
                                                            onMouseEnter={(e) => {
                                                                e.stopPropagation();
                                                                setTooltip({
                                                                    x,
                                                                    y,
                                                                    label: d.label,
                                                                    value: d.value,
                                                                    visible: true,
                                                                });
                                                            }}
                                                            onMouseLeave={() => setTooltip(null)}
                                                            onClick={(e) => {
                                                                e.stopPropagation();
                                                                setTooltip({
                                                                    x,
                                                                    y,
                                                                    label: d.label,
                                                                    value: d.value,
                                                                    visible: true,
                                                                });
                                                            }}
                                                        />
                                                    );
                                                })}

                                                {/* X Axis labels */}
                                                {chartData.map((d, i) => {
                                                    const x = getX(i);
                                                    const showLabel = true;
                                                    if (!showLabel) return null;
                                                    return (
                                                        <text
                                                            key={`x-label-mb-${i}`}
                                                            className="The-Chart-Axis-X-Rev-Mb"
                                                            x={x}
                                                            y={390}
                                                            textAnchor="middle"
                                                            fontSize="10"
                                                            fill="var(--text-muted)"
                                                        >
                                                            {d.label}
                                                        </text>
                                                    );
                                                })}

                                                {/* Y Axis labels */}
                                                {Array.from({ length: 5 }).map((_, i) => {
                                                    const val = (chartMaxValue * (4 - i)) / 4;
                                                    const y = 40 + i * 80;
                                                    return (
                                                        <text
                                                            key={`y-label-mb-${i}`}
                                                            className="The-Chart-Axis-Y-Rev-Mb"
                                                            x={30}
                                                            y={y}
                                                            textAnchor="end"
                                                            fontSize="10"
                                                            fill="var(--text-muted)"
                                                        >
                                                            {formatCurrency(val)}
                                                        </text>
                                                    );
                                                })}

                                                {/* Axis lines */}
                                                <line className="The-Chart-Axis-Line-Rev-Mb" x1={PLOT_LEFT} y1={360} x2={PLOT_RIGHT} y2={360} />
                                                <line className="The-Chart-Axis-Line-Rev-Mb" x1={PLOT_LEFT} y1={40} x2={PLOT_LEFT} y2={360} />
                                            </svg>
                                            {tooltip && tooltip.visible && (
                                                <div
                                                    ref={tooltipElCallback}
                                                    className="The-Chart-Tooltip-Rev-Mb"
                                                    style={{
                                                        left: tooltipLeft,
                                                        top: tooltipTop,
                                                    }}
                                                >
                                                    <div className="The-Tooltip-Label-Rev-Mb">{tooltip.label}</div>
                                                    <div className="The-Tooltip-Value-Rev-Mb">
                                                        Rp {tooltip.value.toLocaleString('en-US')}
                                                    </div>
                                                </div>
                                            )}
                                        </div>

                                        {/* Peak info card */}
                                        <div className="The-Peak-Card-Rev-Mb">
                                            <div className="The-Peak-Label-Rev-Mb">
                                                <span></span>
                                                Peak {chartView === 'day' ? peakItem?.label : chartView === 'month' ? peakItem?.label : peakItem?.label}
                                            </div>
                                            <div className="The-Peak-Value-Rev-Mb">
                                                Rp {maxValue.toLocaleString('en-US')}
                                            </div>
                                            <div className="The-Peak-Sub-Rev-Mb">
                                                Contribution {peakContribution.toFixed(1)}% of {chartView === 'day' ? 'daily' : chartView === 'month' ? 'monthly' : 'yearly'} revenue
                                            </div>
                                        </div>

                                        <div className="The-Chart-Info-Rev-Mb">
                                            <div className="The-Chart-Dot-Legend-Rev-Mb"></div>
                                            <span>Cashier Transaction Volume / {chartView === 'day' ? 'Day' : chartView === 'month' ? 'Month' : 'Year'}</span>
                                            <span className="The-Chart-Dot-Legend-Rev-Mb" style={{ background: 'rgba(63, 229, 108, 0.3)' }}></span>
                                            <span>Revenue Trend</span>
                                        </div>
                                    </div>

                                </div>






                            </div>




                        </div>

                    </section>
                </section>










            </section>
        </ConfigProvider>
    );
}
