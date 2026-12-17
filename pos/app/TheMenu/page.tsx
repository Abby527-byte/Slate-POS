"use client"

import "./styless.css"

import Sider from "../Sider/page"
import "../Dashboard/style.css"
import Header from "../Header/page"

import { Sora } from 'next/font/google';
import { useEffect, useState } from "react";
import { PlusOutlined, PlusCircleOutlined, FileImageOutlined, ExclamationCircleOutlined, EditOutlined } from "@ant-design/icons";
import { Divider, Input, Button, Modal, Form, ConfigProvider, Upload, message, App } from "antd";
import { useTheme } from "../components/ThemeProvider";

const sora = Sora({
    subsets: ['latin'],
    weight: ['100', '200', '300', '400', '500', '600', '700', '800'],
    variable: '--font-sora',
});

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

function TheMenu() {
    const { theme } = useTheme();
    const isLight = theme === "light";

    const [activeLink, setActiveLink] = useState("manageMenu");
    const [Filter, setFilter] = useState("All");
    const [TheModal, setTheModal] = useState(false);
    const [selectedCategory, setSelectedCategory] = useState("Food");
    const [imageFile, setImageFile] = useState<File | null>(null);
    const [imagePreview, setImagePreview] = useState<string | null>(null);
    const [form] = Form.useForm();
    const [username, setUsername] = useState("Quest");
    const [loading, setLoading] = useState(false);
    const [menus, setMenus] = useState<any[]>([]);
    const [filteredMenus, setFilteredMenus] = useState<any[]>([]);
    const [editMode, setEditMode] = useState(false);
    const [editingMenu, setEditingMenu] = useState<any>(null);
    const [headerSearchQuery, setHeaderSearchQuery] = useState("");
    const [mobileSearchQuery, setMobileSearchQuery] = useState("");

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

    const handleImageUpload = (file: File) => {
        const maxSize = 2 * 1024 * 1024; // 2MB
        if (file.size > maxSize) {
            message.error('Ukuran file terlalu besar! Maksimal 2MB');
            return false;
        }

        const validTypes = ['image/jpeg', 'image/jpg', 'image/png', 'image/gif', 'image/webp'];
        if (!validTypes.includes(file.type)) {
            message.error('Tipe file tidak didukung! Gunakan JPG, PNG, GIF, atau WEBP');
            return false;
        }

        if (imagePreview && imagePreview.startsWith('blob:')) {
            URL.revokeObjectURL(imagePreview);
        }

        setImageFile(file);
        setImagePreview(URL.createObjectURL(file));
        message.success('Gambar berhasil dipilih!');

        return false;
    };

    const handleRemoveImage = () => {
        if (imagePreview && imagePreview.startsWith('blob:')) {
            URL.revokeObjectURL(imagePreview);
        }
        setImageFile(null);
        setImagePreview(null);
    };

    useEffect(() => {
        const userString = localStorage.getItem('user');
        if (userString) {
            const user = JSON.parse(userString);
            setUsername(user.username || "Guest");
        }

        fetchMenus();
    }, []);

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

    useEffect(() => {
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

    const fetchMenus = async () => {
        try {
            const token = localStorage.getItem('token');
            if (!token) return;

            const response = await fetch(`${API_URL}/api/menu`, {
                headers: {
                    'Authorization': `Bearer ${token}`,
                },
            });

            const data = await response.json();
            if (response.ok) {
                setMenus(data.menus);
                setFilteredMenus(data.menus);
            }
        } catch (error) {
            console.error('Error fetching menus:', error);
        }
    };

    const handleSubmitMenu = async (values: any) => {
        setLoading(true);
        try {
            const token = localStorage.getItem('token');

            if (!token) {
                message.error('Token tidak ditemukan, silakan login kembali');
                setLoading(false);
                return;
            }

            const formData = new FormData();
            formData.append('name', values.menuName);
            formData.append('price', String(parseInt(values.price, 10)));
            formData.append('category', selectedCategory);
            if (imageFile) {
                formData.append('image', imageFile);
            }

            const response = await fetch(`${API_URL}/api/menu`, {
                method: 'POST',
                headers: {
                    'Authorization': `Bearer ${token}`,
                },
                body: formData,
            });

            const data = await response.json();

            if (response.ok) {
                message.success('Menu berhasil ditambahkan!');
                handleCloseModal();
                fetchMenus();
            } else {
                console.error('Error response:', data);
                message.error(data.message || 'Gagal menambahkan menu');
            }
        } catch (error) {
            console.error('Error:', error);
            message.error('Terjadi kesalahan koneksi ke server');
        } finally {
            setLoading(false);
        }
    };

    const handleEditMenu = (menu: any) => {
        setEditMode(true);
        setEditingMenu(menu);
        setSelectedCategory(menu.category);
        setImageFile(null);
        setImagePreview(getImageUrl(menu.image));
        form.setFieldsValue({
            menuName: menu.name,
            price: menu.price,
            category: menu.category,
        });
        setTheModal(true);
    };

    const handleUpdateMenu = async (values: any) => {
        setLoading(true);
        try {
            const token = localStorage.getItem('token');

            if (!token) {
                message.error('Token tidak ditemukan, silakan login kembali');
                setLoading(false);
                return;
            }

            const formData = new FormData();
            formData.append('name', values.menuName);
            formData.append('price', String(parseInt(values.price, 10)));
            formData.append('category', selectedCategory);
            if (imageFile) {
                formData.append('image', imageFile);
            }

            const response = await fetch(`${API_URL}/api/menu/${editingMenu.id}`, {
                method: 'PUT',
                headers: {
                    'Authorization': `Bearer ${token}`,
                },
                body: formData,
            });

            const data = await response.json();

            if (response.ok) {
                message.success('Menu berhasil diupdate!');
                handleCloseModal();
                fetchMenus();
            } else {
                console.error('Error response:', data);
                message.error(data.message || 'Gagal mengupdate menu');
            }
        } catch (error) {
            console.error('Error:', error);
            message.error('Terjadi kesalahan koneksi ke server');
        } finally {
            setLoading(false);
        }
    };

    const handleDeleteMenu = (menuId: number, menuName: string) => {
        Modal.confirm({
            title: 'Konfirmasi Hapus Menu',
            icon: <ExclamationCircleOutlined style={{ color: 'var(--accent-primary)' }} />,
            content: `Are you sure want to delete "${menuName}"?`,
            okText: 'Ya, Delete',
            cancelText: 'Cancel',
            okButtonProps: {
                style: {
                    backgroundColor: 'var(--accent-primary)',
                    borderColor: 'var(--accent-primary)',
                    color: '#000',
                    fontWeight: 'bold',
                }
            },
            cancelButtonProps: {
                style: {
                    backgroundColor: 'transparent',
                    borderColor: 'var(--border-color)',
                }
            },
            onOk: async () => {
                try {
                    const token = localStorage.getItem('token');
                    if (!token) {
                        message.error('Token tidak ditemukan');
                        return;
                    }

                    const response = await fetch(`${API_URL}/api/menu/${menuId}`, {
                        method: 'DELETE',
                        headers: {
                            'Authorization': `Bearer ${token}`,
                        },
                    });

                    const data = await response.json();

                    if (response.ok) {
                        message.success('Menu berhasil dihapus!');
                        fetchMenus();
                    } else {
                        message.error(data.message || 'Gagal menghapus menu');
                    }
                } catch (error) {
                    console.error('Error:', error);
                    message.error('Terjadi kesalahan koneksi ke server');
                }
            },
        });
    };

    const handleCloseModal = () => {
        if (imagePreview && imagePreview.startsWith('blob:')) {
            URL.revokeObjectURL(imagePreview);
        }
        setTheModal(false);
        setImageFile(null);
        setImagePreview(null);
        form.resetFields();
        setSelectedCategory("Food");
        setEditMode(false);
        setEditingMenu(null);
    };

    const handleFormSubmit = (values: any) => {
        if (editMode) {
            handleUpdateMenu(values);
        } else {
            handleSubmitMenu(values);
        }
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

                        <section className="The-Section-Menu">
                            <div className="The-Container-Menu">
                                <div className="The-In-Container-Menu">
                                    <div>
                                        <div className="The-Title-Menu">Management Menu</div>
                                        <div className="The-Desc-Menu">Manage your inventory and menu list directly.</div>
                                    </div>

                                    <div className="All-Div-3-Box-Menu">
                                        <div className="Menu-Box">
                                            <div className="Div-Text-Box">
                                                <div className="Header-box-Menu">Total Menu</div>
                                                <div style={{ display: "flex", gap: "0.5vw", alignItems: "baseline" }}>
                                                    <div className="The-number-Box">{menus.length}</div>
                                                    <div className="The-Item-Menu-Text">Item</div>
                                                </div>
                                                <div className="The-Desc-Box">All categories active</div>
                                            </div>
                                            <div>
                                                <svg className="The-Icon-Box" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="35" height="35"><path fill="none" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.5" d="M3.25 2.75v7a3 3 0 0 0 3 3h1m4-10v7a3 3 0 0 1-3 3h-1m0-10v10m0 0v8.5m13.5 0v-6.5m0 0V3.286a.536.536 0 0 0-.536-.536a4.464 4.464 0 0 0-4.464 4.464v5.536a2 2 0 0 0 2 2z" /></svg>
                                            </div>
                                        </div>

                                        <div className="Menu-Box">
                                            <div className="Div-Text-Box">
                                                <div className="Header-box-Menu">Total Food</div>
                                                <div style={{ display: "flex", gap: "0.5vw", alignItems: "baseline" }}>
                                                    <div className="The-number-Box">{menus.filter((menu: any) => menu.category === 'Food').length}</div>
                                                    <div className="The-Item-Menu-Text">Item</div>
                                                </div>
                                                <div style={{ display: "flex", alignItems: "center", gap: "1vw" }}>
                                                    <div className="The-Food-Drink-Desc">Food</div>
                                                    <div style={{ letterSpacing: "1px", fontSize: "1vw", color: "var(--text-muted)" }}>Active in the catalog</div>
                                                </div>
                                            </div>
                                            <div>
                                                <svg className="The-Icon-Box" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="35" height="35"><g fill="none" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2"><path d="M5 12a2 2 0 0 1-2-2a9 7 0 0 1 18 0a2 2 0 0 1-2 2l-3.5 4.1c-.8 1-2.4 1.1-3.4.3L7 12" /><path d="M11.7 16H4a2 2 0 0 1 0-4h16a2 2 0 0 1 0 4h-4.3M5 16a2 2 0 0 0-2 2c0 1.7 1.3 3 3 3h12c1.7 0 3-1.3 3-3a2 2 0 0 0-2-2" /></g></svg>
                                            </div>
                                        </div>

                                        <div className="Menu-Box">
                                            <div className="Div-Text-Box">
                                                <div className="Header-box-Menu">Total Drink</div>
                                                <div style={{ display: "flex", gap: "0.5vw", alignItems: "baseline" }}>
                                                    <div className="The-number-Box">{menus.filter((menu: any) => menu.category === 'Drink').length}</div>
                                                    <div className="The-Item-Menu-Text">Item</div>
                                                </div>
                                                <div style={{ display: "flex", alignItems: "center", gap: "1vw" }}>
                                                    <div className="The-Food-Drink-Desc">Drink</div>
                                                    <div style={{ letterSpacing: "1px", fontSize: "1vw", color: "var(--text-muted)" }}>Active in the catalog</div>
                                                </div>
                                            </div>
                                            <div>
                                                <svg className="The-Icon-Box" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512" width="35" height="35"><path fill="currentColor" d="m273.637 128l3.809 32h96.43l-8 64H252.573l-7.442-64h.089l-3.809-32l-.045-.389l-9.041-77.745L230.247 32H104v32h97.753l7.442 64h-91.319l40.5 323.969A32.05 32.05 0 0 0 190.125 480h147.75a32.05 32.05 0 0 0 31.753-28.031L410.124 128Zm-119.513 32h58.792l7.442 64h-58.234Zm183.765 288H190.124l-24-192h57.955l13.953 120h32.215l-13.954-120H361.88Z" /></svg>
                                            </div>
                                        </div>
                                    </div>

                                    <div className="Div-Filter-Content-Dashboard">
                                        <Button onClick={() => setFilter("All")} className={`The-Filter-Button ${Filter === "All" ? "active" : ""}`}>All</Button>
                                        <Button onClick={() => setFilter("Food")} className={`The-Filter-Button ${Filter === "Food" ? "active" : ""}`}>Food</Button>
                                        <Button onClick={() => setFilter("Drink")} className={`The-Filter-Button ${Filter === "Drink" ? "active" : ""}`}>Drink</Button>
                                    </div>

                                    {/* List Menu */}
                                    <div className="Menu-Grid-Container">
                                        {filteredMenus.map((menu) => (
                                            <div key={menu.id} className="Menu-Card">
                                                <div className="Menu-Card-Image">
                                                    {menu.image ? (
                                                        <img src={getImageUrl(menu.image) || ''} alt={menu.name} />
                                                    ) : (
                                                        <div className="Menu-Card-No-Image">
                                                            <FileImageOutlined />
                                                            <div>No Image</div>
                                                        </div>
                                                    )}
                                                </div>

                                                <div className="Menu-Card-Content">
                                                    <div className="Menu-Card-Header">
                                                        <div className="Menu-Card-Name">{menu.name}</div>
                                                        <div className={`Menu-Card-Category ${menu.category === 'Food' ? 'food' : 'drink'}`}>
                                                            {menu.category}
                                                        </div>
                                                    </div>

                                                    <div className="Menu-Card-Price">
                                                        Rp {menu.price.toLocaleString('id-ID')}
                                                    </div>

                                                    <div className="Menu-Card-Actions">
                                                        <Button
                                                            className="Menu-Edit-Btn"
                                                            onClick={() => handleEditMenu(menu)}
                                                        >
                                                            Edit
                                                        </Button>
                                                        <Button
                                                            className="Menu-Delete-Btn"
                                                            danger
                                                            onClick={() => handleDeleteMenu(menu.id, menu.name)}
                                                        >
                                                            Delete
                                                        </Button>
                                                    </div>
                                                </div>
                                            </div>
                                        ))}

                                        {/* Add New Menu Card */}
                                        <div className="The-Add-Box-Menu" onClick={() => setTheModal(true)}>
                                            <Button className="The-Plus-Button-Add-Menu">
                                                <PlusOutlined />
                                            </Button>
                                            <div className="Add-New-item-text">Add new item</div>
                                            <div style={{ fontSize: "1vw", color: "var(--text-muted)" }}>Click to register menu</div>
                                        </div>
                                    </div>

                                    <Modal
                                        open={TheModal}
                                        onCancel={handleCloseModal}
                                        footer={null}
                                        className="The-Modal-Form-Menu"
                                        width="35vw"
                                    >
                                        <Form form={form} layout="vertical" onFinish={handleFormSubmit}>
                                            <div className="Div-Top-Modal-Menu">
                                                {editMode ? (
                                                    <>
                                                        <EditOutlined style={{ color: "var(--accent-primary)", fontSize: "1.3vw" }} />
                                                        <div style={{ fontSize: "1.3vw", fontWeight: "bold" }}>Edit Menu</div>
                                                    </>
                                                ) : (
                                                    <>
                                                        <PlusCircleOutlined style={{ color: "var(--accent-primary)", fontSize: "1.3vw" }} />
                                                        <div style={{ fontSize: "1.3vw", fontWeight: "bold" }}>Add New Menu</div>
                                                    </>
                                                )}
                                            </div>
                                            <div className="The-Desc-form">
                                                {editMode ? 'Update menu item information' : 'Complete the new menu item information'}
                                            </div>

                                            <Divider style={{ background: "var(--border-color)", margin: "1.5vw 0" }} />

                                            {/* Image Upload Section */}
                                            <Form.Item
                                                label={
                                                    <span className="The-Title-Menus">
                                                        Picture of the menu <span style={{ color: "var(--text-muted)", fontWeight: "normal" }}>(Opsional)</span>
                                                    </span>
                                                }
                                            >
                                                <div className="Image-Upload-Container">
                                                    {!imagePreview ? (
                                                        <Upload
                                                            accept="image/*"
                                                            showUploadList={false}
                                                            beforeUpload={handleImageUpload}
                                                            className="Upload-Area"
                                                        >
                                                            <div className="Upload-Box">
                                                                <FileImageOutlined style={{ fontSize: "2.5vw", color: "var(--accent-primary)" }} />
                                                                <div style={{ fontSize: "1vw", fontWeight: "bold", marginTop: "1vw", color: "var(--text-muted)" }}>
                                                                    Click or drag an image file to this area.
                                                                </div>
                                                                <div style={{ fontSize: "0.75vw", color: "var(--text-muted)", marginTop: "0.3vw" }}>
                                                                    Max 2MB (JPG/PNG)
                                                                </div>
                                                            </div>
                                                        </Upload>
                                                    ) : (
                                                        <div className="Image-Preview-Container">
                                                            <img src={imagePreview} alt="Preview" className="Image-Preview" />
                                                            <Button
                                                                onClick={handleRemoveImage}
                                                                className="Remove-Image-Btn"
                                                                danger
                                                            >
                                                                ✕  Delete Picture
                                                            </Button>
                                                        </div>
                                                    )}
                                                </div>
                                            </Form.Item>

                                            {/* Menu Name */}
                                            <Form.Item
                                                name="menuName"
                                                label={<span className="The-Title-Menus">Menu Name</span>}
                                                rules={[{ required: true, message: "Please type the menu name" }]}
                                            >
                                                <Input
                                                    placeholder="Example: Special fried rice"
                                                    style={{
                                                        backgroundColor: "var(--input-bg)",
                                                        color: "var(--text-primary)",
                                                        border: "1px solid var(--border-color)",
                                                        padding: "0.7vw",
                                                        fontSize: "1vw"
                                                    }}
                                                />
                                            </Form.Item>

                                            {/* Category */}
                                            <Form.Item
                                                name="category"
                                                label={<span className="The-Title-Menus">Category </span>}
                                                rules={[{ required: true, message: "Chosee category" }]}
                                            >
                                                <div className="Category-Buttons-Menu">
                                                    <Button
                                                        onClick={() => {
                                                            setSelectedCategory("Food");
                                                            form.setFieldsValue({ category: "Food" });
                                                        }}
                                                        className={`Category-Btn-Menu ${selectedCategory === "Food" ? "active" : ""}`}
                                                    >
                                                        FOOD
                                                    </Button>
                                                    <Button
                                                        onClick={() => {
                                                            setSelectedCategory("Drink");
                                                            form.setFieldsValue({ category: "Drink" });
                                                        }}
                                                        className={`Category-Btn-Menu ${selectedCategory === "Drink" ? "active" : ""}`}
                                                    >
                                                        DRINK
                                                    </Button>
                                                </div>
                                            </Form.Item>

                                            {/* Price */}
                                            <Form.Item
                                                name="price"
                                                label={<span className="The-Title-Menus">Price (Rp)</span>}
                                                rules={[{ required: true, message: "Please type the price" }]}
                                            >
                                                <Input
                                                    type="number"
                                                    placeholder="Example: 25000"
                                                    style={{
                                                        backgroundColor: "var(--input-bg)",
                                                        color: "var(--text-primary)",
                                                        border: "1px solid var(--border-color)",
                                                        padding: "0.7vw",
                                                        fontSize: "1vw"
                                                    }}
                                                />
                                            </Form.Item>

                                            <div style={{ display: "flex", justifyContent: "flex-end", gap: "1vw", marginTop: "1.5vw" }}>
                                                <Button onClick={handleCloseModal}>Cancel</Button>
                                                <Button
                                                    type="primary"
                                                    htmlType="submit"
                                                    loading={loading}
                                                    style={{
                                                        backgroundColor: "var(--accent-primary)",
                                                        borderColor: "var(--accent-primary)",
                                                        color: "#000",
                                                        fontWeight: "bold",
                                                    }}
                                                >
                                                    {editMode ? "Save Changes" : "Add Menu"}
                                                </Button>
                                            </div>
                                        </Form>
                                    </Modal>
                                </div>
                            </div>
                        </section>
                    </div>
                </div>
            </section>
        </ConfigProvider>
    );
}