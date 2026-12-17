"use client"
import "./style.css"
import Sider from "../Sider/page"
import Header from "../Header/page"

import { Modak, Sora } from 'next/font/google';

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
import { use, useEffect, useState } from "react";
import Link from 'next/link';
import { AppstoreOutlined, ShopFilled, SearchOutlined, FileAddOutlined, SettingOutlined, FileImageOutlined, PlusOutlined, MinusOutlined, DeleteOutlined, CheckOutlined, SnippetsFilled, EditOutlined } from "@ant-design/icons";
import { Divider, Input, Button, Modal, Form, ConfigProvider, message } from "antd";
import { useTheme } from "../components/ThemeProvider";
import { getAlertSettings, getOverdueOrderIds, startAlertSoundLoop, stopAlertSoundLoop } from "../components/alertSound";


const sora = Sora({
    subsets: ['latin'],
    weight: ['100', '200', '300', '400', '500', '600', '700', '800'],
    variable: '--font-sora',
});


interface MenuItem {
    id: number;
    name: string;
    price: number;
    category: string;
    image: string | null;
    user_id: number;
    created_at: string;
}

interface SelectedItem extends MenuItem {
    quantity: number;
}

interface OrderItem {
    id: number;
    order_id: number;
    menu_id: number;
    qty: number;
    name: string;
    price: number;
    category: string;
    image: string | null;
}

interface Order {
    id: number;
    customer_name: string;
    status: string;
    notes: string | null;
    user_id: number;
    created_at: string;
    items: OrderItem[];
    total: number;
}

export default function Dashboard() {

    const [activeLink, setActiveLink] = useState("dashboard");
    const [Filter, setFilter] = useState("All");
    const [ModalFilter, setModalFilter] = useState("All")
    const [TheModal, setTheModal] = useState(false)
    const [currentTime, setCurrentTime] = useState(new Date());
    const [username, setUsername] = useState("Guest");
    const [menus, setMenus] = useState<MenuItem[]>([]);
    const [allMenus, setAllMenus] = useState<MenuItem[]>([]);
    const [filteredMenus, setFilteredMenus] = useState<MenuItem[]>([]);
    const [searchQuery, setSearchQuery] = useState("");
    const [headerSearchQuery, setHeaderSearchQuery] = useState("");
    const [selectedItems, setSelectedItems] = useState<SelectedItem[]>([]);
    const [orders, setOrders] = useState<Order[]>([]);
    const [form] = Form.useForm();
    const [editingOrder, setEditingOrder] = useState<Order | null>(null);
    const [editModal, setEditModal] = useState(false);
    const [theOrderModal, setTheOrderModal] = useState(false);
    const { theme, setTheme } = useTheme();
    const [mobileSearchQuery, setMobileSearchQuery] = useState("");
    const isLight = theme === 'light';
    const [alertOrderIds, setAlertOrderIds] = useState<number[]>([]);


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
        // Ambil data user dari localStorage
        const userString = localStorage.getItem('user');
        if (userString) {
            const user = JSON.parse(userString);
            setUsername(user.username || "Guest");
        }
    }, []);

    // Fetch menu dari database untuk modal
    useEffect(() => {
        const fetchMenus = async () => {
            try {
                const token = localStorage.getItem('token');
                if (!token) {
                    console.error('Token tidak ditemukan');
                    return;
                }

                const response = await fetch('http://localhost:5000/api/menu', {
                    method: 'GET',
                    headers: {
                        'Authorization': `Bearer ${token}`,
                        'Content-Type': 'application/json'
                    }
                });

                if (response.ok) {
                    const data = await response.json();
                    setMenus(data.menus);
                    setAllMenus(data.menus);
                } else {
                    console.error('Failed to fetch menus');
                }
            } catch (error) {
                console.error('Error fetching menus:', error);
            }
        };

        if (TheModal || editModal) {
            fetchMenus();
        }
    }, [TheModal, editModal]);

    // Load menus on component mount
    useEffect(() => {
        const loadMenus = async () => {
            try {
                const token = localStorage.getItem('token');
                if (!token) return;

                const response = await fetch('http://localhost:5000/api/menu', {
                    method: 'GET',
                    headers: {
                        'Authorization': `Bearer ${token}`,
                        'Content-Type': 'application/json'
                    }
                });

                if (response.ok) {
                    const data = await response.json();
                    setMenus(data.menus);
                    setAllMenus(data.menus);
                    setFilteredMenus(data.menus);
                }
            } catch (error) {
                console.error('Error loading menus:', error);
            }
        };

        loadMenus();
    }, []);

    // Sync header search
    useEffect(() => {
        const storedSearch = localStorage.getItem('headerSearchQuery');
        if (storedSearch !== null) {
            setHeaderSearchQuery(storedSearch);
        }

        const handleHeaderSearchChange = () => {
            const stored = localStorage.getItem('headerSearchQuery');
            setHeaderSearchQuery(stored || "");
        };

        window.addEventListener('headerSearchChange', handleHeaderSearchChange);
        window.addEventListener('storage', handleHeaderSearchChange);
        return () => {
            window.removeEventListener('headerSearchChange', handleHeaderSearchChange);
            window.removeEventListener('storage', handleHeaderSearchChange);
        };
    }, []);

    // Filter menu for dashboard display
    useEffect(() => {
        let result = allMenus;
        if (Filter !== "All") {
            result = result.filter(menu => menu.category === Filter);
        }
        if (headerSearchQuery.trim()) {
            const query = headerSearchQuery.toLowerCase();
            result = result.filter(menu => menu.name.toLowerCase().includes(query));
        }
        setFilteredMenus(result);
    }, [Filter, allMenus, headerSearchQuery]);





    // Filter menu untuk modal berdasarkan kategori dan search
    const filteredMenusForModal = menus.filter(menu => {
        const matchesCategory = ModalFilter === "All" || menu.category === ModalFilter;
        const matchesSearch = menu.name.toLowerCase().includes(searchQuery.toLowerCase());
        return matchesCategory && matchesSearch;
    });

    // Handle quantity changes
    const handleAddItem = (menu: MenuItem) => {
        const existingItem = selectedItems.find(item => item.id === menu.id);
        if (existingItem) {
            setSelectedItems(selectedItems.map(item =>
                item.id === menu.id ? { ...item, quantity: item.quantity + 1 } : item
            ));
        } else {
            setSelectedItems([...selectedItems, { ...menu, quantity: 1 }]);
        }
    };

    const handleRemoveItem = (menuId: number) => {
        const existingItem = selectedItems.find(item => item.id === menuId);
        if (existingItem && existingItem.quantity > 1) {
            setSelectedItems(selectedItems.map(item =>
                item.id === menuId ? { ...item, quantity: item.quantity - 1 } : item
            ));
        } else {
            setSelectedItems(selectedItems.filter(item => item.id !== menuId));
        }
    };

    const getItemQuantity = (menuId: number) => {
        const item = selectedItems.find(item => item.id === menuId);
        return item ? item.quantity : 0;
    };

    // Calculate subtotal
    const calculateSubtotal = () => {
        return selectedItems.reduce((total, item) => total + (item.price * item.quantity), 0);
    };

    // Format currency
    const formatCurrency = (amount: number) => {
        return new Intl.NumberFormat('id-ID', {
            style: 'currency',
            currency: 'IDR',
            minimumFractionDigits: 0
        }).format(amount);
    };

    // Fetch orders dari database
    const fetchOrders = async () => {
        try {
            const token = localStorage.getItem('token');
            if (!token) {
                console.error('Token tidak ditemukan');
                return;
            }

            const response = await fetch('http://localhost:5000/api/orders', {
                method: 'GET',
                headers: {
                    'Authorization': `Bearer ${token}`,
                    'Content-Type': 'application/json'
                }
            });

            if (response.ok) {
                const data = await response.json();
                setOrders(data.orders);
            } else {
                console.error('Failed to fetch orders');
            }
        } catch (error) {
            console.error('Error fetching orders:', error);
        }
    };

    // Load orders on component mount
    useEffect(() => {
        fetchOrders();
        // Refresh orders setiap 5 detik
        const interval = setInterval(fetchOrders, 5000);
        return () => clearInterval(interval);
    }, []);

    // Sistem alert: cek order "diproses" yang melewati batas menit dari Setting
    useEffect(() => {
        const checkAlerts = () => {
            const settings = getAlertSettings();
            const overdue = getOverdueOrderIds(orders, settings);

            // Update state cuma kalau daftar berubah (biar ga render tiap detik)
            setAlertOrderIds(prev => {
                const same = prev.length === overdue.length && prev.every(id => overdue.includes(id));
                return same ? prev : overdue;
            });

            // Soundnya loop terus selama masih ada order overdue,
            // berhenti pas semua order selesai (Done) / terhapus / alert dimatikan
            if (overdue.length > 0) {
                startAlertSoundLoop();
            } else {
                stopAlertSoundLoop();
            }
        };

        checkAlerts();
        const alertInterval = setInterval(checkAlerts, 1000);
        // Berhentiin sound pas keluar halaman Dashboard biar ga nyangkut
        return () => {
            clearInterval(alertInterval);
            stopAlertSoundLoop();
        };
    }, [orders]);

    // Submit order
    const handleSubmitOrder = async (values: any) => {
        try {
            const token = localStorage.getItem('token');
            if (!token) {
                message.error('Token tidak ditemukan. Silakan login kembali.');
                return;
            }

            if (selectedItems.length === 0) {
                message.warning('Pilih minimal 1 item menu!');
                return;
            }

            const orderData = {
                customer_name: values.customerName,
                notes: values.notes || '',
                items: selectedItems.map(item => ({
                    menu_id: item.id,
                    quantity: item.quantity
                }))
            };

            const response = await fetch('http://localhost:5000/api/orders', {
                method: 'POST',
                headers: {
                    'Authorization': `Bearer ${token}`,
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify(orderData)
            });

            if (response.ok) {
                const data = await response.json();
                message.success('Order berhasil ditambahkan!');

                // Reset form dan state
                form.resetFields();
                setSelectedItems([]);
                setSearchQuery('');
                setModalFilter('All');
                setTheModal(false);

                // Refresh orders
                fetchOrders();
            } else {
                const error = await response.json();
                message.error(`Gagal menambahkan order: ${error.message}`);
            }
        } catch (error) {
            console.error('Error submitting order:', error);
            message.error('Terjadi kesalahan saat menambahkan order');
        }
    };

    // Delete order
    const handleDeleteOrder = async (orderId: number) => {
        try {
            const token = localStorage.getItem('token');
            const response = await fetch(`http://localhost:5000/api/orders/${orderId}`, {
                method: 'DELETE',
                headers: {
                    'Authorization': `Bearer ${token}`,
                }
            });

            if (response.ok) {
                message.success('Order berhasil dihapus!');
                fetchOrders();
            } else {
                message.error('Gagal menghapus order');
            }
        } catch (error) {
            console.error('Error deleting order:', error);
            message.error('Terjadi kesalahan saat menghapus order');
        }
    };

    // Complete order (update status to 'selesai')
    const handleUpdateStatus = async (orderId: number, newStatus: string) => {
        try {
            const token = localStorage.getItem('token');

            const response = await fetch(`http://localhost:5000/api/orders/${orderId}/status`, {
                method: 'PATCH',
                headers: {
                    'Authorization': `Bearer ${token}`,
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({ status: 'selesai' })
            });

            if (response.ok) {
                message.success('Order berhasil diselesaikan!');
                fetchOrders();
            } else {
                message.error('Gagal menyelesaikan order');
            }
        } catch (error) {
            console.error('Error completing order:', error);
            message.error('Terjadi kesalahan saat menyelesaikan order');
        }
    };

    // Open edit modal
    const handleEditOrder = (order: Order) => {
        setEditingOrder(order);

        // Set form values
        form.setFieldsValue({
            customerName: order.customer_name,
            notes: order.notes || ''
        });

        // Set selected items from order
        const itemsWithQuantity: SelectedItem[] = order.items.map(item => ({
            id: item.menu_id,
            name: item.name,
            price: item.price,
            category: item.category,
            image: item.image,
            user_id: order.user_id,
            created_at: order.created_at,
            quantity: item.qty
        }));

        setSelectedItems(itemsWithQuantity);
        setEditModal(true);
    };

    // Update order
    const handleUpdateOrder = async (values: any) => {
        try {
            const token = localStorage.getItem('token');
            if (!token) {
                message.error('Token tidak ditemukan. Silakan login kembali.');
                return;
            }

            if (selectedItems.length === 0) {
                message.warning('Pilih minimal 1 item menu!');
                return;
            }

            if (!editingOrder) return;

            const orderData = {
                customer_name: values.customerName,
                notes: values.notes || '',
                items: selectedItems.map(item => ({
                    menu_id: item.id,
                    quantity: item.quantity
                }))
            };

            const response = await fetch(`http://localhost:5000/api/orders/${editingOrder.id}`, {
                method: 'PUT',
                headers: {
                    'Authorization': `Bearer ${token}`,
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify(orderData)
            });

            if (response.ok) {
                message.success('Order berhasil diupdate!');

                // Reset form dan state
                form.resetFields();
                setSelectedItems([]);
                setSearchQuery('');
                setModalFilter('All');
                setEditModal(false);
                setEditingOrder(null);

                // Refresh orders
                fetchOrders();
            } else {
                const error = await response.json();
                message.error(`Gagal mengupdate order: ${error.message}`);
            }
        } catch (error) {
            console.error('Error updating order:', error);
            message.error('Terjadi kesalahan saat mengupdate order');
        }
    };


    useEffect(() => {
        // Filter menu berdasarkan kategori dan search header + mobile search
        let result = menus;
        if (Filter !== "All") {
            result = result.filter(menu => menu.category === Filter);
        }
        const searchQuery = (headerSearchQuery || mobileSearchQuery).trim();
        if (searchQuery) {
            const query = searchQuery.toLowerCase();
            result = result.filter(menu => menu.name.toLowerCase().includes(query));
        }
        setFilteredMenus(result);
    }, [Filter, menus, headerSearchQuery, mobileSearchQuery]);

    // Calculate total orders count and total value
    const totalOrdersCount = orders.filter(order => order.status === 'diproses').length;
    const totalOrdersValue = orders
        .filter(order => order.status === 'diproses')
        .reduce((sum, order) => sum + order.total, 0);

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



                <div className="All-Dashboard-Section The-All-Dashboard-Section-Pc">

                    <Sider />





                    <div className="All-Content-Dash">

                        <Header />




                        <section className="Section-Content-Dashboard">
                            <div className="Content-Container-Dash">

                                <div className="All-In-Container-Dash">

                                    <div className="All-Div-Top-Dash">
                                        <div>
                                            <div className="The-Title-Text-Content">Menu of the day</div>
                                            <div className="The-Desc-Text-Content">Select items to add orders to the active list.</div>

                                        </div>

                                        <div>
                                            <Button onClick={() => setTheModal(true)} className="The-Add-Order-Food-Button">+ Add Order</Button>
                                        </div>


                                        <Modal
                                            open={TheModal}
                                            onCancel={() => setTheModal(false)}
                                            footer={null}
                                            className="The-Modal-Form"
                                            width="600px"
                                        >
                                            <Form layout="vertical" form={form} onFinish={handleSubmitOrder}>
                                                <div className="Div-Top-Modal">
                                                    <FileAddOutlined style={{ color: "var(--accent-primary)", fontSize: "1.1vw" }} />
                                                    <div style={{ fontSize: "1.3vw", fontWeight: "bold" }}>Add new order</div>
                                                    <div className="the-Draft-Text">Draft</div>
                                                </div>

                                                <Divider style={{ background: "var(--border-color)" }} />

                                                <Form.Item
                                                    name="customerName"
                                                    label={<span style={{ color: "var(--text-primary)", fontSize: "1vw" }}>Customer name / Table name</span>}
                                                    rules={[{
                                                        required: true, message: "Please enter the customer's name or table number."
                                                    }]}
                                                >
                                                    <Input
                                                        placeholder="Table 04 - Customer 4"
                                                        className="Modal-Input-Style"
                                                        style={{
                                                            backgroundColor: "var(--input-bg)",
                                                            color: "var(--text-primary)",
                                                            border: "1px solid var(--border-color)",
                                                            padding: "0.7vw",
                                                            fontSize: "1vw"
                                                        }}
                                                    />
                                                </Form.Item>

                                                <Form.Item
                                                    name="items"
                                                    label={<span style={{ color: "var(--text-primary)", fontSize: "1vw" }}>Selected Item ({selectedItems.length} Item)</span>}
                                                // rules={[{
                                                //     required: true, message: "Please select the item"
                                                // }]}
                                                >
                                                    <div className="Modal-Item-Section">
                                                        <div className="Modal-Item-Filter-Buttons">
                                                            <Button onClick={() => setModalFilter("All")} className={`Modal-Filter-Btn ${ModalFilter === "All" ? "active" : ""}`}>All</Button>
                                                            <Button onClick={() => setModalFilter("Food")} className={`Modal-Filter-Btn  ${ModalFilter === "Food" ? "active" : ""}`}>Food</Button>
                                                            <Button onClick={() => setModalFilter("Drink")} className={`Modal-Filter-Btn  ${ModalFilter === "Drink" ? "active" : ""}`}>Drink</Button>
                                                        </div>

                                                        <Input
                                                            value={searchQuery}
                                                            onChange={(e) => setSearchQuery(e.target.value)}
                                                            placeholder="Search the menu..."
                                                            className="Modal-Input-Styless"
                                                            prefix={<SearchOutlined style={{ color: "var(--text-muted)" }} />}
                                                            style={{
                                                                backgroundColor: "var(--input-bg)",
                                                                color: "var(--text-primary)",
                                                                border: "1px solid var(--border-color)",
                                                                padding: "0.5vw",
                                                                fontSize: "0.9vw",
                                                                marginTop: "1vw"
                                                            }}

                                                        />


                                                        <div className="Div-Modal-Items">
                                                            {filteredMenusForModal.length > 0 ? (
                                                                filteredMenusForModal.map((menu) => {
                                                                    const quantity = getItemQuantity(menu.id);
                                                                    return (
                                                                        <div key={menu.id} className="The-Box-Items">
                                                                            <div>
                                                                                <div style={{ fontSize: "1.1vw", fontWeight: "bold" }}>{menu.name}</div>
                                                                                <div style={{ color: "var(--text-secondary)", fontSize: "0.9vw" }}>{menu.category}</div>
                                                                            </div>

                                                                            <div style={{ display: "flex", alignItems: "center", gap: "1vw" }}>
                                                                                <div style={{ color: "var(--text-primary)", fontWeight: "bold", fontSize: "1.1vw" }}>
                                                                                    {formatCurrency(menu.price)}
                                                                                </div>

                                                                                {quantity === 0 ? (
                                                                                    <Button
                                                                                        onClick={() => handleAddItem(menu)}
                                                                                        style={{
                                                                                            backgroundColor: "var(--accent-primary)",
                                                                                            color: "black",
                                                                                            border: "none",
                                                                                            borderRadius: "0.3vw",
                                                                                            fontSize: "1vw",
                                                                                            fontWeight: "bold",
                                                                                            padding: "0.3vw 0.8vw",
                                                                                            cursor: "pointer"
                                                                                        }}
                                                                                    >
                                                                                        <PlusOutlined />
                                                                                    </Button>
                                                                                ) : (
                                                                                    <div style={{ display: "flex", alignItems: "center", gap: "0.5vw" }}>
                                                                                        <Button
                                                                                            onClick={() => handleRemoveItem(menu.id)}
                                                                                            style={{
                                                                                                backgroundColor: "var(--border-color)",
                                                                                                color: "var(--text-primary)",
                                                                                                border: "1px solid var(--accent-primary)",
                                                                                                borderRadius: "0.3vw",
                                                                                                fontSize: "1vw",
                                                                                                padding: "0.3vw 0.6vw",
                                                                                                cursor: "pointer",
                                                                                                minWidth: "2vw"
                                                                                            }}
                                                                                        >
                                                                                            <MinusOutlined />
                                                                                        </Button>
                                                                                        <span style={{
                                                                                            color: "var(--accent-primary)",
                                                                                            fontSize: "1.2vw",
                                                                                            fontWeight: "bold",
                                                                                            minWidth: "2vw",
                                                                                            textAlign: "center"
                                                                                        }}>
                                                                                            {quantity}
                                                                                        </span>
                                                                                        <Button
                                                                                            onClick={() => handleAddItem(menu)}
                                                                                            style={{
                                                                                                backgroundColor: "var(--accent-primary)",
                                                                                                color: "black",
                                                                                                border: "none",
                                                                                                borderRadius: "0.3vw",
                                                                                                fontSize: "1vw",
                                                                                                padding: "0.3vw 0.6vw",
                                                                                                cursor: "pointer",
                                                                                                minWidth: "2vw"
                                                                                            }}
                                                                                        >
                                                                                            <PlusOutlined />
                                                                                        </Button>
                                                                                    </div>
                                                                                )}
                                                                            </div>
                                                                        </div>
                                                                    );
                                                                })
                                                            ) : (
                                                                <div style={{
                                                                    color: "var(--text-secondary)",
                                                                    textAlign: "center",
                                                                    padding: "2vw",
                                                                    fontSize: "1vw"
                                                                }}>
                                                                    {menus.length === 0 ? "No menu yet. Please add a menu first." : "Menu not found."}
                                                                </div>
                                                            )}
                                                        </div>


                                                    </div>
                                                </Form.Item>

                                                <Form.Item
                                                    name="notes"
                                                    label={<span style={{ color: "var(--text-primary)", fontSize: "1vw" }}>Order Notes (Optional)</span>}
                                                >
                                                    <Input.TextArea
                                                        className="Modal-Input-Style"
                                                        placeholder="Less ice, with zero sugar for coffee"
                                                        rows={3}
                                                        style={{
                                                            backgroundColor: "var(--input-bg)",
                                                            color: "var(--text-primary)",
                                                            border: "1px solid var(--border-color)",
                                                            fontSize: "0.9vw"
                                                        }}
                                                    />
                                                </Form.Item>

                                                <div className="Modal-Footer-Summary">
                                                    <div className="Modal-Summary-Row">
                                                        <span style={{ color: "var(--text-secondary)", fontSize: "1vw" }}>ORDER SUBTOTAL</span>
                                                        <span style={{ fontSize: "1.5vw", fontWeight: "bold", color: "var(--accent-primary)" }}>{formatCurrency(calculateSubtotal())}</span>
                                                    </div>
                                                </div>

                                                <div className="Modal-Action-Buttons">
                                                    <Button
                                                        onClick={() => {
                                                            setTheModal(false);
                                                            form.resetFields();
                                                            setSelectedItems([]);
                                                        }}
                                                        className="Modal-Cancel-Btn"
                                                    >
                                                        Cancel
                                                    </Button>
                                                    <Button
                                                        type="primary"
                                                        htmlType="submit"
                                                        className="Modal-Submit-Btn"
                                                    >
                                                        Add Order +
                                                    </Button>
                                                </div>
                                            </Form>
                                        </Modal>

                                        {/* EDIT ORDER MODAL */}
                                        <Modal
                                            open={editModal}
                                            onCancel={() => {
                                                setEditModal(false);
                                                setEditingOrder(null);
                                                form.resetFields();
                                                setSelectedItems([]);
                                            }}
                                            footer={null}
                                            className="The-Modal-Form"
                                            width="600px"
                                        >
                                            <Form layout="vertical" form={form} onFinish={handleUpdateOrder}>
                                                <div className="Div-Top-Modal">
                                                    <FileAddOutlined style={{ color: "#FFA500", fontSize: "1.1vw" }} />
                                                    <div style={{ fontSize: "1.3vw", fontWeight: "bold" }}>Edit Order</div>
                                                    <div className="the-Edit-Text">Editing</div>
                                                </div>

                                                <Divider style={{ background: "var(--border-color)" }} />

                                                <Form.Item
                                                    name="customerName"
                                                    label={<span style={{ color: "var(--text-primary)", fontSize: "1vw" }}>Customer name / Table name</span>}
                                                    rules={[{
                                                        required: true, message: "Mohon isi nama pelanggan atau nomor meja"
                                                    }]}
                                                >
                                                    <Input
                                                        placeholder="Table 04 - Customer 4"
                                                        className="Modal-Input-Style"
                                                        style={{
                                                            backgroundColor: "var(--input-bg)",
                                                            color: "var(--text-primary)",
                                                            border: "1px solid var(--border-color)",
                                                            padding: "0.7vw",
                                                            fontSize: "1vw"
                                                        }}
                                                    />
                                                </Form.Item>

                                                <Form.Item
                                                    name="items"
                                                    label={<span style={{ color: "var(--text-primary)", fontSize: "1vw" }}>Selected Item ({selectedItems.length} Item)</span>}

                                                >
                                                    <div className="Modal-Item-Section">
                                                        <div className="Modal-Item-Filter-Buttons">
                                                            <Button onClick={() => setModalFilter("All")} className={`Modal-Filter-Btn ${ModalFilter === "All" ? "active" : ""}`}>All</Button>
                                                            <Button onClick={() => setModalFilter("Food")} className={`Modal-Filter-Btn  ${ModalFilter === "Food" ? "active" : ""}`}>Food</Button>
                                                            <Button onClick={() => setModalFilter("Drink")} className={`Modal-Filter-Btn  ${ModalFilter === "Drink" ? "active" : ""}`}>Drink</Button>
                                                        </div>

                                                        <Input
                                                            value={searchQuery}
                                                            onChange={(e) => setSearchQuery(e.target.value)}
                                                            placeholder="Search the menu..."
                                                            className="Modal-Input-Styless"
                                                            prefix={<SearchOutlined style={{ color: "var(--text-muted)" }} />}
                                                            style={{
                                                                backgroundColor: "var(--input-bg)",
                                                                color: "var(--text-primary)",
                                                                border: "1px solid var(--border-color)",
                                                                padding: "0.5vw",
                                                                fontSize: "0.9vw",
                                                                marginTop: "1vw"
                                                            }}
                                                        />

                                                        <div className="Div-Modal-Items">
                                                            {filteredMenusForModal.length > 0 ? (
                                                                filteredMenusForModal.map((menu) => {
                                                                    const quantity = getItemQuantity(menu.id);
                                                                    return (
                                                                        <div key={menu.id} className="The-Box-Items">
                                                                            <div>
                                                                                <div style={{ fontSize: "1.1vw", fontWeight: "bold" }}>{menu.name}</div>
                                                                                <div style={{ color: "var(--text-secondary)", fontSize: "0.9vw" }}>{menu.category}</div>
                                                                            </div>

                                                                            <div style={{ display: "flex", alignItems: "center", gap: "1vw" }}>
                                                                                <div style={{ color: "var(--text-primary)", fontWeight: "bold", fontSize: "1.1vw" }}>
                                                                                    {formatCurrency(menu.price)}
                                                                                </div>

                                                                                {quantity === 0 ? (
                                                                                    <Button
                                                                                        onClick={() => handleAddItem(menu)}
                                                                                        style={{
                                                                                            backgroundColor: "var(--accent-primary)",
                                                                                            color: "black",
                                                                                            border: "none",
                                                                                            borderRadius: "0.3vw",
                                                                                            fontSize: "1vw",
                                                                                            fontWeight: "bold",
                                                                                            padding: "0.3vw 0.8vw",
                                                                                            cursor: "pointer"
                                                                                        }}
                                                                                    >
                                                                                        <PlusOutlined />
                                                                                    </Button>
                                                                                ) : (
                                                                                    <div style={{ display: "flex", alignItems: "center", gap: "0.5vw" }}>
                                                                                        <Button
                                                                                            onClick={() => handleRemoveItem(menu.id)}
                                                                                            style={{
                                                                                                backgroundColor: "var(--border-color)",
                                                                                                color: "var(--text-primary)",
                                                                                                border: "1px solid var(--accent-primary)",
                                                                                                borderRadius: "0.3vw",
                                                                                                fontSize: "1vw",
                                                                                                padding: "0.3vw 0.6vw",
                                                                                                cursor: "pointer",
                                                                                                minWidth: "2vw"
                                                                                            }}
                                                                                        >
                                                                                            <MinusOutlined />
                                                                                        </Button>
                                                                                        <span style={{
                                                                                            color: "var(--accent-primary)",
                                                                                            fontSize: "1.2vw",
                                                                                            fontWeight: "bold",
                                                                                            minWidth: "2vw",
                                                                                            textAlign: "center"
                                                                                        }}>
                                                                                            {quantity}
                                                                                        </span>
                                                                                        <Button
                                                                                            onClick={() => handleAddItem(menu)}
                                                                                            style={{
                                                                                                backgroundColor: "var(--accent-primary)",
                                                                                                color: "black",
                                                                                                border: "none",
                                                                                                borderRadius: "0.3vw",
                                                                                                fontSize: "1vw",
                                                                                                padding: "0.3vw 0.6vw",
                                                                                                cursor: "pointer",
                                                                                                minWidth: "2vw"
                                                                                            }}
                                                                                        >
                                                                                            <PlusOutlined />
                                                                                        </Button>
                                                                                    </div>
                                                                                )}
                                                                            </div>
                                                                        </div>
                                                                    );
                                                                })
                                                            ) : (
                                                                <div style={{
                                                                    color: "var(--text-secondary)",
                                                                    textAlign: "center",
                                                                    padding: "2vw",
                                                                    fontSize: "1vw"
                                                                }}>
                                                                    {menus.length === 0 ? "Belum ada menu. Silakan tambahkan menu terlebih dahulu." : "Menu tidak ditemukan."}
                                                                </div>
                                                            )}
                                                        </div>
                                                    </div>
                                                </Form.Item>

                                                <Form.Item
                                                    name="notes"
                                                    label={<span style={{ color: "var(--text-primary)", fontSize: "1vw" }}>Order Notes (Optional)</span>}
                                                >
                                                    <Input.TextArea
                                                        className="Modal-Input-Style"
                                                        placeholder="Less ice, with zero sugar for coffee"
                                                        rows={3}
                                                        style={{
                                                            backgroundColor: "var(--input-bg)",
                                                            color: "var(--text-primary)",
                                                            border: "1px solid var(--border-color)",
                                                            fontSize: "0.9vw"
                                                        }}
                                                    />
                                                </Form.Item>

                                                <div className="Modal-Footer-Summary">
                                                    <div className="Modal-Summary-Row">
                                                        <span style={{ color: "var(--text-secondary)", fontSize: "1vw" }}>ORDER SUBTOTAL</span>
                                                        <span style={{ fontSize: "1.5vw", fontWeight: "bold", color: "#FFA500" }}>{formatCurrency(calculateSubtotal())}</span>
                                                    </div>
                                                </div>

                                                <div className="Modal-Action-Buttons">
                                                    <Button
                                                        onClick={() => {
                                                            setEditModal(false);
                                                            setEditingOrder(null);
                                                            form.resetFields();
                                                            setSelectedItems([]);
                                                        }}
                                                        className="Modal-Cancel-Btn"
                                                    >
                                                        Cancel
                                                    </Button>
                                                    <Button
                                                        type="primary"
                                                        htmlType="submit"
                                                        className="Modal-Edit-Submit-Btn"
                                                    >
                                                        Update Order
                                                    </Button>
                                                </div>
                                            </Form>
                                        </Modal>

                                    </div>

                                    <div className="Div-Filter-Content-Dashboard">

                                        <Button onClick={() => setFilter("All")} className={`The-Filter-Button ${Filter === "All" ? "active" : ""}`}>All</Button>
                                        <Button onClick={() => setFilter("Food")} className={`The-Filter-Button ${Filter === "Food" ? "active" : ""}`}>Food</Button>
                                        <Button onClick={() => setFilter("Drink")} className={`The-Filter-Button ${Filter === "Drink" ? "active" : ""}`}>Drink</Button>

                                    </div>



                                    {/* Menu Display */}
                                    <div className="Menu-Grid-Container-Dash">
                                        {filteredMenus.length > 0 ? (
                                            filteredMenus.map((menu) => (
                                                <div key={menu.id} className="Menu-Card-Dash">
                                                    <div className="Menu-Card-Image-Dash">
                                                {menu.image ? (
                                                    <img src={getImageUrl(menu.image) || ''} alt={menu.name} />
                                                ) : (
                                                    <div className="Menu-Card-No-Image-Dash">
                                                        <FileImageOutlined />
                                                        <div>No Image</div>
                                                    </div>
                                                )}
                                                    </div>

                                                    <div className="Menu-Card-Content-Dash">
                                                        <div className="Menu-Card-Header-Dash">
                                                            <div className="Menu-Card-Name-Dash">{menu.name}</div>
                                                            <div className={`Menu-Card-Category-Dash ${menu.category === 'Food' ? 'food' : 'drink'}`}>
                                                                {menu.category}
                                                            </div>
                                                        </div>

                                                        <div className="Menu-Card-Price-Dash">
                                                            Rp {menu.price.toLocaleString('id-ID')}
                                                        </div>
                                                    </div>
                                                </div>
                                            ))
                                        ) : (
                                            <div className="Empty-Menu-State">
                                                <div style={{ fontSize: "1.2vw", color: "var(--text-secondary)" }}>
                                                    No menu yet</div>
                                                <div style={{ fontSize: "0.9vw", color: "var(--text-secondary)", marginTop: "0.5vw" }}>
                                                    Add a menu on the Management Menu page
                                                </div>
                                            </div>
                                        )}
                                    </div>


                                </div>

                            </div>


                            <div className="Right-Content-Container">

                                <div className="Header-Right-Content">
                                    <div>
                                        <div className="Title-Right-Content">Active Order</div>
                                        <div className="Desc-Right-Content">Queues & Processing</div>
                                    </div>

                                    <div className="Div-Total-Item-Text">

                                        <div>Item: </div>
                                        <div style={{ color: "var(--accent-primary)" }}>{totalOrdersCount}</div>
                                    </div>
                                </div>

                                <Divider style={{ color: "var(--border-color)", background: "var(--border-color)", marginTop: "-1vw" }} />


                                {/* THE ORDER LAYOUT */}




                                <div className="Container-Order-Dash">
                                    {orders.filter(order => order.status === 'diproses').length > 0 ? (
                                        orders.filter(order => order.status === 'diproses').map((order) => (
                                            <div key={order.id} className={`Div-Order-Dash ${alertOrderIds.includes(order.id) ? "order-alert" : ""}`}>
                                                <div className="Order-Header">
                                                    <div>
                                                        <div className="Order-Customer-Name">{order.customer_name}</div>
                                                        <div className="Order-Date">{new Date(order.created_at).toLocaleString('id-ID')}</div>
                                                    </div>
                                                    <div className="Order-Status-Badge">{order.status}</div>
                                                </div>

                                                <Divider style={{ background: "var(--border-color)", margin: "1vw 0" }} />

                                                <div className="Order-Items-List">
                                                    {order.items.map((item, idx) => (
                                                        <div key={idx} className="Order-Item">
                                                            <div className="Order-Item-Info">
                                                                <div className="Order-Item-Name">{item.name}</div>
                                                                <div className="Order-Item-Category">{item.category}</div>
                                                            </div>
                                                            <div className="Order-Item-Right">
                                                                <div className="Order-Item-Qty">x{item.qty}</div>
                                                                <div className="Order-Item-Price">{formatCurrency(item.price * item.qty)}</div>
                                                            </div>
                                                        </div>
                                                    ))}
                                                </div>

                                                <Divider style={{ background: "var(--border-color)", margin: "1vw 0" }} />

                                                <div className="Order-Total">
                                                    <span>Total:</span>
                                                    <span className="Order-Total-Amount">{formatCurrency(order.total)}</span>
                                                </div>

                                                {order.notes && (
                                                    <>
                                                        <Divider style={{ background: "var(--border-color)", margin: "1vw 0" }} />
                                                        <div className="Order-Notes">
                                                            <div className="Order-Notes-Label">Notes:</div>
                                                            <div className="Order-Notes-Text">{order.notes}</div>
                                                        </div>
                                                    </>
                                                )}

                                                <div className="Order-Actions">
                                                    <Button
                                                        onClick={() => handleUpdateStatus(order.id, 'selesai')}
                                                        className="Order-Complete-Btn"
                                                    >
                                                        ✓ Done
                                                    </Button>
                                                    <Button
                                                        onClick={() => handleEditOrder(order)}
                                                        className="Order-Edit-Btn"
                                                    >
                                                        ✎ Edit
                                                    </Button>
                                                </div>
                                            </div>
                                        ))
                                    ) : (
                                        <div className="Empty-Orders">
                                            <div style={{ fontSize: "3vw", marginBottom: "1vw" }}><SnippetsFilled /></div>
                                            <div style={{ fontSize: "1.2vw", color: "var(--text-secondary)" }}>No active orders yet</div>
                                        </div>
                                    )}
                                </div>

                                <div className="Footer-Container-Dash-Order">
                                    <div className="Div-Top-Text-Footer-Dash">
                                        <div className="Text-Summary-Footer-Dash">VALUE SUMMARY</div>
                                        <div style={{ fontSize: "1vw", color: "var(--accent-primary)" }}>{totalOrdersCount} Order</div>
                                    </div>

                                    <div className="Div-Top-Text-Footer-Dash">
                                        <div style={{ fontSize: "1vw", fontWeight: "bold", color: "var(--text-primary)" }}>Total:</div>
                                        <div style={{ fontSize: "2.5vw", color: "var(--accent-primary)", fontWeight: "bold" }}>{formatCurrency(totalOrdersValue)}</div>
                                    </div>
                                </div>
                            </div>
                        </section>

                    </div>
                </div>


                <section />



            </section>







            <div />




            {/* MOBILE VERSION */}


            <section className="Dashboard-Section-Mb">

                <Header />

                <div className="Dashboard-Container-Mb">
                    <div className="Dashboard-All-In-Mb">

                        <div className="The-Top-Div-Dashboard-Mb">
                            <div className="The-Title-Top-Dashboard-Mb">Menu of the day</div>
                            <div className="The-Desc-Top-Dashboard-Mb">Select items to add orders to the active list.</div>
                        </div>



                        <Input
                            className="The-Input-Search-Dahsboard-Mb"
                            type="text"
                            placeholder="Search The Menu..."
                            prefix={<SearchOutlined />}
                            value={mobileSearchQuery}
                            onChange={(e) => setMobileSearchQuery(e.target.value)}
                        />





                        <div className="The-Div-Filter-Button-Dashboard-Mb">
                            <Button onClick={() => setFilter("All")} className={`The-Filter-Button-Mb ${Filter === "All" ? "active" : ""}`}>All</Button>
                            <Button onClick={() => setFilter("Food")} className={`The-Filter-Button-Mb ${Filter === "Food" ? "active" : ""}`}>Food</Button>
                            <Button onClick={() => setFilter("Drink")} className={`The-Filter-Button-Mb ${Filter === "Drink" ? "active" : ""}`}>Drink</Button>

                        </div>





                        {/* Menu Display */}
                        <div className="Menu-Grid-Container-Dash-Mb">
                            {filteredMenus.length > 0 ? (
                                filteredMenus.map((menu) => (
                                    <div key={menu.id} className="Menu-Card-Dash-Mb">
                                        <div className="Menu-Card-Image-Dash-Mb">
                                                {menu.image ? (
                                                    <img src={getImageUrl(menu.image) || ''} alt={menu.name} />
                                                ) : (
                                                    <div className="Menu-Card-No-Image-Dash-Mb">
                                                        <FileImageOutlined />
                                                        <div>No Image</div>
                                                    </div>
                                                )}
                                        </div>

                                        <div className="Menu-Card-Content-Dash-Mb">
                                            <div className="Menu-Card-Header-Dash-Mb">
                                                <div className={`Menu-Card-Category-Dash-Mb ${menu.category === 'Food' ? 'food' : 'drink'}`}>
                                                    {menu.category}
                                                </div>
                                                <div className="Menu-Card-Name-Dash-Mb">{menu.name}</div>
                                            </div>

                                            <div className="Menu-Card-Price-Dash-Mb">
                                                Rp {menu.price.toLocaleString('id-ID')}
                                            </div>
                                        </div>
                                    </div>
                                ))
                            ) : (
                                <div className="Empty-Menu-State-Mb">
                                    <div style={{ fontSize: "7vw", color: "var(--text-secondary)" }}>
                                        No menu yet</div>
                                    <div style={{ fontSize: "4vw", color: "var(--text-secondary)", marginTop: "0.5vw" }}>
                                        Add a menu on the Management Menu page
                                    </div>
                                </div>
                            )}
                        </div>






                        <div className="Div-Two-The-Order-Button-Mb">
                            <Button onClick={() => setTheOrderModal(true)} className="Mb-The-Order-Btn">Total order: {totalOrdersCount}</Button>
                            <Button onClick={() => setTheModal(true)} className="Mb-Add-Order-Btn">Add order</Button>
                        </div>

                       

                        {/* MOBILE THE-ORDER MODAL */}
                        <Modal
                            open={theOrderModal}
                            onCancel={() => setTheOrderModal(false)}
                            footer={null}
                            className="The-Modal-Form Mb-The-Order-Modal"
                            width="92vw"
                        >
                            <div className="Mb-TheOrder-Header">
                                <ShopFilled style={{ color: "var(--accent-primary)", fontSize: "24px" }} />
                                <div style={{ fontSize: "20px", fontWeight: "bold", color: "var(--text-primary)" }}>Active Orders</div>
                            </div>

                            <Divider style={{ background: "var(--border-color)", margin: "16px 0" }} />

                            <div className="Mb-TheOrder-List">
                                {orders.filter(order => order.status === 'diproses').length > 0 ? (
                                    orders.filter(order => order.status === 'diproses').map((order) => (
                                        <div key={order.id} className={`Mb-TheOrder-Card ${alertOrderIds.includes(order.id) ? "order-alert" : ""}`}>
                                            <div className="Mb-TheOrder-Header">
                                                <div className="Mb-TheOrder-Customer">{order.customer_name}</div>
                                                <div className="Mb-TheOrder-Date">{new Date(order.created_at).toLocaleString('id-ID')}</div>
                                            </div>

                                            <Divider style={{ background: "var(--border-color)", margin: "12px 0" }} />

                                            <div className="Mb-TheOrder-Items">
                                                {order.items.map((item, idx) => (
                                                    <div key={idx} className="Mb-TheOrder-Item">
                                                        <div className="Mb-TheOrder-Item-Info">
                                                            <div className="Mb-TheOrder-Item-Name">{item.name}</div>
                                                            <div className="Mb-TheOrder-Item-Category">{item.category}</div>
                                                        </div>
                                                        <div className="Mb-TheOrder-Item-Right">
                                                            <div className="Mb-TheOrder-Item-Qty">x{item.qty}</div>
                                                            <div className="Mb-TheOrder-Item-Price">{formatCurrency(item.price * item.qty)}</div>
                                                        </div>
                                                    </div>
                                                ))}
                                            </div>

                                            <Divider style={{ background: "var(--border-color)", margin: "12px 0" }} />

                                            <div className="Mb-TheOrder-Total">
                                                <span style={{ color: "var(--text-secondary)" }}>Total:</span>
                                                <span className="Mb-TheOrder-Total-Amount">{formatCurrency(order.total)}</span>
                                            </div>

                                            {order.notes && (
                                                <>
                                                    <Divider style={{ background: "var(--border-color)", margin: "12px 0" }} />
                                                    <div className="Mb-TheOrder-Notes">
                                                        <div className="Mb-TheOrder-Notes-Label">Notes:</div>
                                                        <div className="Mb-TheOrder-Notes-Text">{order.notes}</div>
                                                    </div>
                                                </>
                                            )}

                                            <div className="Mb-TheOrder-Actions">
                                                <Button
                                                    onClick={() => handleUpdateStatus(order.id, 'selesai')}
                                                    className="Mb-TheOrder-Done-Btn"
                                                >
                                                    ✓ Done
                                                </Button>
                                                <Button
                                                    onClick={() => {
                                                        handleEditOrder(order);
                                                        setTheOrderModal(false);
                                                        setEditModal(true);
                                                    }}
                                                    className="Mb-TheOrder-Edit-Btn"
                                                >
                                                    ✎ Edit
                                                </Button>
                                            </div>
                                        </div>
                                    ))
                                ) : (
                                    <div className="Mb-TheOrder-Empty">
                                        <div style={{ fontSize: "48px", marginBottom: "12px" }}><SnippetsFilled /></div>
                                        <div style={{ color: "var(--text-secondary)", fontWeight: "bold" }}>No active orders yet</div>
                                    </div>
                                )}
                            </div>

                            {/* Fixed Total Omset Bar */}
                            <div className="Mb-Omset-Fixed-Bar">
                                <div className="Mb-Omset-Label">TOTAL</div>
                                <div className="Mb-Omset-Value">{formatCurrency(totalOrdersValue)}</div>
                            </div>
                        </Modal>

                      
                        




                    </div>

                </div>


            </section>


            <section />
        </ConfigProvider >
    );
}
