'use client';

import React, { useEffect, useState } from 'react';
import Sider from '../Sider/page';
import Header from '../Header/page';
import {
    Table,
    DatePicker,
    Button,
    Modal,
    App as AntApp,
    ConfigProvider,
    Empty,
    Spin,
    Divider
} from 'antd';
import { DeleteOutlined, DeleteFilled, LineChartOutlined, CalendarOutlined } from '@ant-design/icons';
import dayjs from 'dayjs';
import 'dayjs/locale/id';
import './history.css';
import { Sora } from 'next/font/google';
import { useTheme } from '../components/ThemeProvider';

dayjs.locale('id');

const sora = Sora({
    subsets: ['latin'],
    weight: ['100', '200', '300', '400', '500', '600', '700', '800'],
    variable: '--font-sora',
});

interface OrderItem {
    name: string;
    qty?: number;
    quantity?: number;
}

interface Order {
    id: number;
    items: string;
    status: string;
    total: number;
    created_at: string;
    customer_name: string;
    notes: string;
}

const HistoryContent: React.FC = () => {
    const { modal, message } = AntApp.useApp();
    const [orders, setOrders] = useState<Order[]>([]);
    const [loading, setLoading] = useState(true);
    const [selectedDate, setSelectedDate] = useState(dayjs());
    const [viewMode, setViewMode] = useState<'day' | 'month'>('day');

    // Fetch all orders from database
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
            // Jika response punya property 'orders' gunakan itu, kalau tidak langsung gunakan data
            setOrders(data.orders || data);
        } catch (error) {
            message.error('Gagal mengambil data pesanan');
            console.error(error);
        } finally {
            setLoading(false);
        }
    };

    // Filter orders by selected date/month and status 'selesai'
    const filteredOrders = orders.filter((order) => {
        const orderDate = dayjs(order.created_at);
        if (viewMode === 'month') {
            return orderDate.format('YYYY-MM') === selectedDate.format('YYYY-MM') && order.status === 'selesai';
        }
        const orderDateStr = orderDate.format('YYYY-MM-DD');
        const selectedDateStr = selectedDate.format('YYYY-MM-DD');
        return orderDateStr === selectedDateStr && order.status === 'selesai';
    });

    // Calculate per-day statistics
    const perDayStats = {
        omset: filteredOrders.reduce((sum, order) => sum + order.total, 0),
        orders: filteredOrders.length,
    };

    // Calculate all-time statistics (for the 2 boxes)
    const completedOrders = orders.filter((order) => order.status === 'selesai');
    const allTimeStats = {
        omset: completedOrders.reduce((sum, order) => sum + order.total, 0),
        orders: completedOrders.length,
    };

    // Delete single order
    const handleDeleteOrder = (orderId: number) => {
        modal.confirm({
            title: 'Delete Order',
            content: 'Anda yakin ingin menghapus pesanan ini?',
            okText: 'Delete',
            cancelText: 'Cancel',
            okButtonProps: { danger: true },
            onOk: async () => {
                try {
                    const token = localStorage.getItem('token');
                    const response = await fetch(`http://localhost:5000/api/orders/${orderId}`, {
                        method: 'DELETE',
                        headers: {
                            'Authorization': `Bearer ${token}`,
                        }
                    });
                    if (!response.ok) throw new Error('Failed to delete order');
                    message.success('Order successfully deleted');
                    fetchOrders();
                } catch (error) {
                    message.error('Gagal menghapus pesanan');
                    console.error(error);
                }
            },
        });
    };

    // Delete all orders for selected day
    const handleDeleteDay = () => {
        if (filteredOrders.length === 0) {
            message.warning('Tidak ada pesanan untuk hari ini');
            return;
        }

        modal.confirm({
            title: 'Delete Today Orders',
            content: `Anda yakin ingin menghapus semua ${filteredOrders.length} pesanan pada tanggal ${selectedDate.format(
                'DD MMMM YYYY'
            )}?`,
            okText: 'Delete All',
            cancelText: 'Cancel',
            okButtonProps: { danger: true },
            onOk: async () => {
                try {
                    const token = localStorage.getItem('token');
                    let successCount = 0;
                    for (const order of filteredOrders) {
                        try {
                            const response = await fetch(`http://localhost:5000/api/orders/${order.id}`, {
                                method: 'DELETE',
                                headers: {
                                    'Authorization': `Bearer ${token}`,
                                }
                            });
                            if (response.ok) successCount++;
                        } catch (error) {
                            console.error(`Failed to delete order ${order.id}:`, error);
                        }
                    }
                    message.success(`${successCount} pesanan berhasil dihapus`);
                    fetchOrders();
                } catch (error) {
                    message.error('Gagal menghapus pesanan');
                    console.error(error);
                }
            },
        });
    };

    // Delete all orders for selected month
    const handleDeleteMonth = () => {
        if (filteredOrders.length === 0) {
            message.warning('Tidak ada pesanan untuk bulan ini');
            return;
        }

        modal.confirm({
            title: 'Delete Month Orders',
            content: `Anda yakin ingin menghapus semua ${filteredOrders.length} pesanan pada bulan ${selectedDate.format(
                'MMMM YYYY'
            )}?`,
            okText: 'Delete All',
            cancelText: 'Cancel',
            okButtonProps: { danger: true },
            onOk: async () => {
                try {
                    const token = localStorage.getItem('token');
                    let successCount = 0;
                    for (const order of filteredOrders) {
                        try {
                            const response = await fetch(`http://localhost:5000/api/orders/${order.id}`, {
                                method: 'DELETE',
                                headers: {
                                    'Authorization': `Bearer ${token}`,
                                }
                            });
                            if (response.ok) successCount++;
                        } catch (error) {
                            console.error(`Failed to delete order ${order.id}:`, error);
                        }
                    }
                    message.success(`${successCount} pesanan berhasil dihapus`);
                    fetchOrders();
                } catch (error) {
                    message.error('Gagal menghapus pesanan');
                    console.error(error);
                }
            },
        });
    };
    const handleDeleteAll = () => {
        const allCompletedOrders = orders.filter((order) => order.status === 'selesai');

        if (allCompletedOrders.length === 0) {
            message.warning('Tidak ada pesanan untuk dihapus');
            return;
        }

        modal.confirm({
            title: 'Delete all orders',
            content: `Are you sure want to delete all ${allCompletedOrders.length} Orders from all days? This action cannot be undone!`,
            okText: 'Delete all',
            cancelText: 'Cancel',
            okButtonProps: { danger: true },
            onOk: async () => {
                try {
                    const token = localStorage.getItem('token');
                    let successCount = 0;
                    for (const order of allCompletedOrders) {
                        try {
                            const response = await fetch(`http://localhost:5000/api/orders/${order.id}`, {
                                method: 'DELETE',
                                headers: {
                                    'Authorization': `Bearer ${token}`,
                                }
                            });
                            if (response.ok) successCount++;
                        } catch (error) {
                            console.error(`Failed to delete order ${order.id}:`, error);
                        }
                    }
                    message.success(`${successCount} Order successfully deleted`);
                    fetchOrders();
                } catch (error) {
                    message.error('Gagal menghapus pesanan');
                    console.error(error);
                }
            },
        });
    };

    const getOrderItems = (items: Order['items'] | OrderItem[]): OrderItem[] => {
        if (Array.isArray(items)) return items;
        if (typeof items === 'string') {
            try {
                const parsed = JSON.parse(items);
                return Array.isArray(parsed) ? parsed : [];
            } catch {
                return [];
            }
        }
        return [];
    };

    const columns = [
        {
            title: 'DATE',
            dataIndex: 'created_at',
            key: 'created_at',
            render: (text: string) => (
                <div style={{ color: 'var(--text-primary)' }}>
                    {dayjs(text).format('DD/MM/YYYY HH:mm')} WIB
                </div>
            ),
            width: 180,
        },
        {
            title: 'ORDER DETAILS',
            dataIndex: 'items',
            key: 'items',
            render: (items: any, record: Order) => {
                // items sudah berupa array dari backend, tidak perlu parse
                if (Array.isArray(items)) {
                    return (
                        <div style={{ color: 'var(--text-primary)' }}>
                            <div style={{ marginBottom: '8px', color: 'var(--accent-primary)', fontWeight: 'bold' }}>
                                {record.customer_name}
                            </div>
                            {items.map((item: any, index: number) => (
                                <div key={index}>
                                    <strong>
                                        {item.qty}x {item.name}
                                    </strong>
                                </div>
                            ))}
                        </div>
                    );
                }
                // Fallback jika items adalah string JSON
                if (typeof items === 'string') {
                    try {
                        const parsedItems = JSON.parse(items);
                        if (Array.isArray(parsedItems)) {
                            return (
                                <div style={{ color: 'var(--text-primary)' }}>
                                    <div style={{ marginBottom: '8px', color: 'var(--accent-primary)', fontWeight: 'bold' }}>
                                        {record.customer_name}
                                    </div>
                                    {parsedItems.map((item: any, index: number) => (
                                        <div key={index}>
                                            <strong>
                                                {item.quantity || item.qty}x {item.name}
                                            </strong>
                                        </div>
                                    ))}
                                </div>
                            );
                        }
                    } catch {
                        return <span style={{ color: 'var(--text-primary)' }}>{items}</span>;
                    }
                }
                return <span style={{ color: 'var(--text-primary)' }}>-</span>;
            },
        },
        {
            title: 'STATUS',
            dataIndex: 'status',
            key: 'status',
            render: (status: string) => (
                <span
                    style={{
                        color: '#52c41a',
                        textTransform: 'uppercase',
                        fontWeight: 'bold',
                        background: 'rgba(82, 196, 26, 0.1)',
                        padding: '4px 12px',
                        borderRadius: '4px',
                        border: '1px solid #52c41a',
                    }}
                >
                    ● DONE
                </span>
            ),
            width: 120,
        },
        {
            title: 'TOTAL',
            dataIndex: 'total',
            key: 'total',
            render: (total: number) => (
                <span style={{ color: 'var(--text-primary)' }}>
                    Rp {total.toLocaleString('id-ID')}
                </span>
            ),
            width: 150,
        },
        {
            title: 'ACTION',
            key: 'action',
            render: (_: any, record: Order) => (
                <Button
                    type="text"
                    danger
                    icon={<DeleteOutlined style={{ fontSize: '18px' }} />}
                    onClick={() => handleDeleteOrder(record.id)}
                    className='The-Delete-Button-Action'
                />
            ),
            width: 80,
            align: 'center' as const,
        },
    ];

    return (
        <section className={sora.variable}>
            <div className="All-Dashboard-Section History-Desktop-Wrap">
                <Sider />

                <div className="All-Content-Dash">
                    <Header />

                    <section className="Section-Content-Dashboard">
                        <div className="history-main-container">


                            <div className='The-Div-Top-Text-History'>
                                <div className='The-Title-Text-History'>Transaction History</div>
                                <div className='The-Desc-Text-History'>List of completed order transactions and daily cashier revenue recording.</div>
                            </div>



                            {/* 2 Summary Boxes */}


                            <div className="history-summary-boxes">

                                <div className="summary-box-history">
                                    <div className="box-label-history">Total Turnover</div>
                                    <div className="box-value-history">
                                        Rp {allTimeStats.omset.toLocaleString('id-ID')}
                                    </div>

                                    <div className='The-Bottom-Box-Div'>
                                        <div className='The-Circle-Box'></div>
                                        <div style={{ color: "var(--text-muted)", fontSize: "1vw" }}>Recorded for all turnover</div>
                                    </div>
                                </div>





                                <div className="summary-box-history">
                                    <div className="box-label-history">Total Order</div>
                                    <div className="box-value-history">{allTimeStats.orders}</div>

                                    <div className='The-Bottom-Box-Div'>
                                        <div className='The-Circle-Box'></div>
                                        <div style={{ color: "var(--text-muted)", fontSize: "1vw" }}>Recorded for all orders</div>
                                    </div>

                                </div>

                            </div>

                            <div className="The-Setting-Divider" />

                            {/* Filter Bar with Date Picker and Delete Buttons */}
                            <div className="history-filter-bar">
                                <div className="filter-left">
                                    <CalendarOutlined className="calendar-icon" />
                                    <div className="view-mode-toggle">
                                        <Button
                                            size="small"
                                            type={viewMode === 'day' ? 'primary' : 'default'}
                                            onClick={() => setViewMode('day')}
                                        >
                                            Day
                                        </Button>
                                        <Button
                                            size="small"
                                            type={viewMode === 'month' ? 'primary' : 'default'}
                                            onClick={() => setViewMode('month')}
                                        >
                                            Month
                                        </Button>
                                    </div>
                                    <DatePicker
                                        value={selectedDate}
                                        onChange={(date) => setSelectedDate(date || dayjs())}
                                        mode={viewMode === 'month' ? 'month' : undefined}
                                        format={viewMode === 'month' ? 'MMMM YYYY' : 'DD MMMM YYYY'}
                                        className="history-date-picker"
                                    />
                                </div>
                                <div className="filter-right">
                                    <Button
                                        danger
                                        icon={<DeleteOutlined />}
                                        onClick={viewMode === 'month' ? handleDeleteMonth : handleDeleteDay}
                                        disabled={filteredOrders.length === 0}
                                        className={`delete-day-btn ${viewMode === 'month' ? 'delete-month-btn' : ''}`}
                                    >

                                        {viewMode === 'month' ? 'Delete Month' : 'Delete Today'}
                                    </Button>
                                    <Button
                                        danger
                                        icon={<DeleteFilled />}
                                        onClick={handleDeleteAll}
                                        disabled={completedOrders.length === 0}
                                        className="delete-all-btn"
                                    >
                                        Delete All
                                    </Button>
                                </div>
                            </div>

                            {/* Table */}
                            <div className="history-table-container">
                                <Spin spinning={loading}>
                                    {filteredOrders.length === 0 && !loading ? (
                                        <Empty
                                            description={
                                                viewMode === 'month'
                                                    ? `There are no orders for ${selectedDate.format('MMMM YYYY')}`
                                                    : 'There are no orders for today'
                                            }
                                            style={{
                                                padding: '50px 0',
                                                backgroundColor: 'var(--bg-card)',
                                                color: 'var(--text-muted)',
                                            }}
                                        />
                                    ) : (
                                        <Table
                                            columns={columns}
                                            dataSource={filteredOrders.map((order) => ({
                                                ...order,
                                                key: order.id,
                                            }))}
                                            pagination={false}
                                            bordered
                                            size="middle"
                                            className="history-table"
                                        />
                                    )}
                                </Spin>
                            </div>

                            {/* Per-Day Summary Footer (below table) */}
                            {filteredOrders.length > 0 && (
                                <div className="history-footer">
                                    <div className="footer-left">
                                        Show: <strong>{perDayStats.orders}</strong> From{' '}
                                        {completedOrders.length} entry
                                    </div>
                                    <div className="footer-right">
                                        Page Accumulation:{' '}
                                        <strong>Rp {perDayStats.omset.toLocaleString('id-ID')}</strong>
                                    </div>
                                </div>
                            )}
                        </div>
                    </section>




                </div>
            </div>



            {/* MOBILE VERSION */}
            <section className={sora.variable}>


                <section className='Section-History-Mb'>


                    <Header />


                    <div className='Container-History-Mb'>

                        <div className='All-In-History-Mb'>

                            <div className='The-Div-Top-Text-History-Mb'>
                                <div className='The-Title-Text-History-Mb'>Transaction History</div>
                                <div className='The-Desc-Text-History-Mb'>List of completed order transactions and daily cashier revenue recording.</div>
                            </div>


                            <div className='The-History-Box-Mb'>
                                <div className='Div-top-Box-History-Mb'>
                                    <div>
                                        <div className='Top-Text-Box-History-Mb'>Total All Turnover</div>
                                        <div className='Price-Box-text-History-Mb'>Rp {allTimeStats.omset.toLocaleString('id-ID')}</div>
                                    </div>

                                    <LineChartOutlined className='Chart-Box-Icon-Mb' />

                                </div>


                                <div className='Div-Total-Order-Box-History-Mb'>
                                    <div className='The-Cirlce-Box-History-Mb'></div>
                                    <div><span style={{ fontWeight: "bold" }}>{allTimeStats.orders}</span> Completed Transactions</div>
                                </div>

                            </div>




                            <div className="The-Setting-Divider-Mb" />




                            {/* Filter Bar with Date Picker and Delete Buttons */}
                            <div className="history-filter-bar-Mb">
                                <div className="filter-left-Mb">
                                    <CalendarOutlined className="calendar-icon-Mb" />
                                    <div className="view-mode-toggle-Mb">
                                        <Button
                                            size="small"
                                            type={viewMode === 'day' ? 'primary' : 'default'}
                                            onClick={() => setViewMode('day')}
                                        >
                                            Hari
                                        </Button>
                                        <Button
                                            size="small"
                                            type={viewMode === 'month' ? 'primary' : 'default'}
                                            onClick={() => setViewMode('month')}
                                        >
                                            Bulan
                                        </Button>
                                    </div>
                                    <DatePicker
                                        value={selectedDate}
                                        onChange={(date) => setSelectedDate(date || dayjs())}
                                        mode={viewMode === 'month' ? 'month' : undefined}
                                        format={viewMode === 'month' ? 'MMMM YYYY' : 'DD MMMM YYYY'}
                                        className="history-date-picker-Mb"
                                    />
                                </div>
                                <div className="filter-right-Mb">
                                    <Button
                                        danger
                                        icon={<DeleteOutlined />}
                                        onClick={viewMode === 'month' ? handleDeleteMonth : handleDeleteDay}
                                        disabled={filteredOrders.length === 0}
                                        className={`delete-day-btn-Mb ${viewMode === 'month' ? 'delete-month-btn-Mb' : ''}`}
                                    >

                                        {viewMode === 'month' ? 'Delete Bulan' : 'Delete Today'}
                                    </Button>
                                    <Button
                                        danger
                                        icon={<DeleteFilled />}
                                        onClick={handleDeleteAll}
                                        disabled={completedOrders.length === 0}
                                        className="delete-all-btn-Mb"
                                    >
                                        Delete All
                                    </Button>
                                </div>
                            </div>

                            {/* Table */}
                            <div className="history-table-container-Mb">
                                <Spin spinning={loading}>
                                    {filteredOrders.length === 0 && !loading ? (
                                        <Empty
                                            description={
                                                viewMode === 'month'
                                                    ? `There are no orders for ${selectedDate.format('MMMM YYYY')}`
                                                    : 'There are no orders for today'
                                            }
                                            className="history-empty-Mb"
                                        />
                                    ) : (
                                        <div className="history-list-Mb">
                                            {filteredOrders.map((order) => (
                                                <div className="history-card-Mb" key={order.id}>
                                                    <div className="history-card-header-Mb">
                                                        <div className="history-card-date-Mb">
                                                            {dayjs(order.created_at).format('DD/MM/YYYY HH:mm')} WIB
                                                        </div>
                                                        <span className="history-status-badge-Mb">● DONE</span>
                                                    </div>

                                                    <div className="history-card-customer-Mb">
                                                        {order.customer_name}
                                                    </div>

                                                    <div className="history-card-items-Mb">
                                                        {getOrderItems(order.items).map((item, index) => (
                                                            <div className="history-card-item-Mb" key={index}>
                                                                <strong>
                                                                    {item.qty ?? item.quantity ?? 0}x {item.name}
                                                                </strong>
                                                            </div>
                                                        ))}
                                                    </div>

                                                    <div className="history-card-footer-Mb">
                                                        <div className="history-card-total-Mb">
                                                            Rp {order.total.toLocaleString('id-ID')}
                                                        </div>
                                                        <Button
                                                            type="text"
                                                            danger
                                                            icon={<DeleteOutlined />}
                                                            onClick={() => handleDeleteOrder(order.id)}
                                                            className="history-delete-btn-Mb"
                                                        />
                                                    </div>
                                                </div>
                                            ))}
                                        </div>
                                    )}
                                </Spin>
                            </div>

                            {/* Per-Day Summary Footer (below table) */}
                            {filteredOrders.length > 0 && (
                                <div className="history-footer-Mb">
                                    <div className="footer-left-Mb">
                                        Show: <strong>{perDayStats.orders}</strong> From{' '}
                                        {completedOrders.length} entry
                                    </div>
                                    <div className="footer-right-Mb">
                                        Page Accumulation:{' '}
                                        <strong>Rp {perDayStats.omset.toLocaleString('id-ID')}</strong>
                                    </div>
                                </div>
                            )}







                        </div>

                    </div>

                </section>

            </section>






        </section>
    );
};

const History: React.FC = () => {
    const { theme } = useTheme();
    const isLight = theme === 'light';

    return (
        <ConfigProvider
            theme={{
                token: {
                    colorPrimary: '#3FE56C',
                    colorBgContainer: isLight ? '#ffffff' : '#1a1a1a',
                    colorBgElevated: isLight ? '#ffffff' : '#1a1a1a',
                    colorText: isLight ? '#1f2937' : '#d0d0d0',
                    colorTextHeading: isLight ? '#1f2937' : '#d0d0d0',
                    colorTextPlaceholder: isLight ? '#6b7280' : '#9CA3AF',
                    colorBorder: isLight ? '#e5e7eb' : '#333',
                    colorSplit: isLight ? '#e5e7eb' : '#333',
                    colorIcon: isLight ? '#4b5563' : '#d0d0d0',
                    colorIconHover: '#3FE56C',
                },
                components: {
                    Modal: {
                        contentBg: isLight ? '#ffffff' : '#141414',
                        headerBg: isLight ? '#ffffff' : '#141414',
                        colorText: isLight ? '#1f2937' : 'white',
                        colorIcon: '#3FE56C',
                        colorIconHover: '#3FE56C',
                    },
                },
            }}
        >
            <AntApp>
                <HistoryContent />
            </AntApp>
        </ConfigProvider>
    );
};

export default History;
