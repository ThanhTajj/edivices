import React, { useState, useRef, useEffect } from "react";
import {
  Button,
  Modal,
  Input,
  Space,
  Select,
  Upload,
  ColorPicker,
  Image,
} from "antd";

import {
  PlusOutlined,
  DeleteOutlined,
  SearchOutlined,
  EditOutlined,
  UploadOutlined,
} from "@ant-design/icons";

import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useSelector } from "react-redux";
import * as ProductService from "../../services/ProductService";
import TableComponent from "../TableComponent/TableComponent";
import * as message from "../Message/Message";
import OrderCell from "../OrderCell/OrderCell";
import { ADMIN_QUERY_KEYS } from "../../services/AdminQueryCache";

const DEFAULT_COLOR = "#f1f5f9";
const MAX_ICON_SIZE = 2 * 1024 * 1024;

const AdminProductType = () => {
  const user = useSelector((state) => state?.user);
  const queryClient = useQueryClient();
  const searchInput = useRef(null);

  const [isOpen, setIsOpen] = useState(false);
  const [typeName, setTypeName] = useState("");
  const [iconFile, setIconFile] = useState(null);
  const [color, setColor] = useState(DEFAULT_COLOR);

  const [isEditOpen, setIsEditOpen] = useState(false);
  const [editTypeName, setEditTypeName] = useState("");
  const [editId, setEditId] = useState(null);
  const [editIconFile, setEditIconFile] = useState(null);
  const [editColor, setEditColor] = useState(DEFAULT_COLOR);
  const [currentIconUrl, setCurrentIconUrl] = useState("");

  const [rowSelected, setRowSelected] = useState("");
  const [sortType, setSortType] = useState(() => {
    return localStorage.getItem("productTypeSort") || "manual";
  });

  const fetchTypes = async () => {
    return await ProductService.getAllTypeProduct(sortType);
  };

  const { data, isLoading } = useQuery({
    queryKey: [...ADMIN_QUERY_KEYS.productTypes, sortType],
    queryFn: fetchTypes,
  });

  const refreshTypes = () => {
    queryClient.invalidateQueries({
      queryKey: ADMIN_QUERY_KEYS.productTypes,
    });
  };

  const validateIcon = (file) => {
    const allowedTypes = [
      "image/png",
      "image/jpeg",
      "image/webp",
    ];

    if (!allowedTypes.includes(file.type)) {
      message.error("Chỉ hỗ trợ ảnh PNG, JPG và WEBP");
      return false;
    }

    if (file.size > MAX_ICON_SIZE) {
      message.error("Dung lượng icon không được vượt quá 2MB");
      return false;
    }

    return true;
  };

  const handleSelectCreateIcon = (file) => {
    if (!validateIcon(file)) {
      return Upload.LIST_IGNORE;
    }

    setIconFile(file);
    return false;
  };

  const handleSelectEditIcon = (file) => {
    if (!validateIcon(file)) {
      return Upload.LIST_IGNORE;
    }

    setEditIconFile(file);
    return false;
  };

  const resetCreateForm = () => {
    setTypeName("");
    setIconFile(null);
    setColor(DEFAULT_COLOR);
  };

  const handleCloseCreate = () => {
    setIsOpen(false);
    resetCreateForm();
  };

  const handleCreateType = async () => {
    if (!typeName.trim()) {
      message.error("Vui lòng nhập tên loại sản phẩm");
      return;
    }

    try {
      const formData = new FormData();

      formData.append("type", typeName.trim());
      formData.append("color", color);

      if (iconFile) {
        formData.append("icon", iconFile);
      }

      const response = await ProductService.createProductType(
        formData,
        user?.access_token
      );

      if (response?.status === "OK") {
        message.success("Tạo loại sản phẩm thành công");

        handleCloseCreate();
        refreshTypes();
      } else {
        message.error(response?.message || "Không thể tạo loại sản phẩm");
      }
    } catch (error) {
      message.error(
        error?.response?.data?.message || "Không thể tạo loại sản phẩm"
      );
    }
  };

  const handleOpenEdit = (record) => {
    setEditId(record._id);
    setEditTypeName(record.type);
    setEditColor(record.color || DEFAULT_COLOR);
    setCurrentIconUrl(record.iconUrl || "");
    setEditIconFile(null);

    setIsEditOpen(true);
  };

  const handleCloseEdit = () => {
    setIsEditOpen(false);
    setEditId(null);
    setEditTypeName("");
    setEditColor(DEFAULT_COLOR);
    setCurrentIconUrl("");
    setEditIconFile(null);
  };

  const handleUpdateType = async () => {
    if (!editTypeName.trim()) {
      message.error("Vui lòng nhập tên loại sản phẩm");
      return;
    }

    try {
      const formData = new FormData();

      formData.append("type", editTypeName.trim());
      formData.append("color", editColor);

      if (editIconFile) {
        formData.append("icon", editIconFile);
      }

      const response = await ProductService.updateProductType(
        editId,
        formData,
        user?.access_token
      );

      if (response?.status === "OK") {
        message.success("Cập nhật loại sản phẩm thành công");

        handleCloseEdit();
        refreshTypes();
      } else {
        message.error(response?.message || "Không thể cập nhật loại sản phẩm");
      }
    } catch (error) {
      message.error(
        error?.response?.data?.message || "Không thể cập nhật loại sản phẩm"
      );
    }
  };

  const handleDeleteType = async (id) => {
    try {
      const res = await ProductService.deleteProductType(
        id,
        user?.access_token
      );

      if (res?.status === "OK") {
        message.success("Xóa thành công");
        refreshTypes();
      } else {
        message.error(res?.message || "Đã xảy ra lỗi");
      }
    } catch (error) {
      message.error("Không thể xóa loại sản phẩm");
    }
  };

  const handleDeleteManyTypes = async (ids) => {
    try {
      const res = await ProductService.deleteManyProductType(
        ids,
        user?.access_token
      );

      if (res?.status === "OK") {
        message.success("Xóa thành công");
        refreshTypes();
      } else {
        message.error(res?.message || "Đã xảy ra lỗi");
      }
    } catch (error) {
      message.error("Không thể xóa các loại sản phẩm");
    }
  };

  const handleSearch = (selectedKeys, confirm) => {
    confirm();
  };

  const handleReset = (clearFilters) => {
    clearFilters();
  };

  const getColumnSearchProps = (dataIndex) => ({
    filterDropdown: ({
      setSelectedKeys,
      selectedKeys,
      confirm,
      clearFilters,
    }) => (
      <div style={{ padding: 8 }}>
        <Input
          ref={searchInput}
          placeholder={`Search ${dataIndex}`}
          value={selectedKeys[0]}
          onChange={(e) =>
            setSelectedKeys(e.target.value ? [e.target.value] : [])
          }
          onPressEnter={() => handleSearch(selectedKeys, confirm)}
          style={{ marginBottom: 8, display: "block" }}
        />

        <Space>
          <Button
            type="primary"
            icon={<SearchOutlined />}
            size="small"
            onClick={() => handleSearch(selectedKeys, confirm)}
          >
            Search
          </Button>

          <Button
            size="small"
            onClick={() => handleReset(clearFilters)}
          >
            Reset
          </Button>
        </Space>
      </div>
    ),

    filterIcon: (filtered) => (
      <SearchOutlined
        style={{ color: filtered ? "#1890ff" : undefined }}
      />
    ),

    onFilter: (value, record) =>
      String(record[dataIndex] || "")
        .toLowerCase()
        .includes(value.toLowerCase()),
  });

  // Table columns
  const columns = [
    {
      title: "Icon",
      dataIndex: "iconUrl",
      width: 90,
      render: (iconUrl) =>
        iconUrl ? (
          <Image
            src={iconUrl}
            alt="Product type icon"
            width={36}
            height={36}
            style={{ objectFit: "contain" }}
          />
        ) : (
          <span style={{ color: "#999" }}>Chưa có</span>
        ),
    },
    {
      title: "Tên loại",
      dataIndex: "type",
      ...getColumnSearchProps("type"),
      render: (value, record) => (
        <span
          style={{
            display: "inline-block",
            padding: "5px 12px",
            borderRadius: 6,
            backgroundColor: record.color || DEFAULT_COLOR,
          }}
        >
          {value}
        </span>
      ),
    },
    {
      title: "Màu sắc",
      dataIndex: "color",
      width: 120,
      render: (value) => (
        <Space>
          <span
            style={{
              width: 22,
              height: 22,
              display: "inline-block",
              borderRadius: 4,
              border: "1px solid #d9d9d9",
              backgroundColor: value || DEFAULT_COLOR,
            }}
          />
          {value || DEFAULT_COLOR}
        </Space>
      ),
    },
    {
      title: "Thứ tự",
      dataIndex: "order",
      render: (value, record) => (
        <OrderCell
          value={value}
          record={record}
          queryClient={queryClient}
          accessToken={user?.access_token}
        />
      ),
    },
    {
      title: "Thao tác",
      dataIndex: "action",
      render: (_, record) => (
        <Space size="middle">
          <DeleteOutlined
            style={{
              color: "red",
              fontSize: 24,
              cursor: "pointer",
            }}
            onClick={() => handleDeleteType(record._id)}
          />

          <EditOutlined
            style={{
              color: "orange",
              fontSize: 24,
              cursor: "pointer",
            }}
            onClick={() => handleOpenEdit(record)}
          />
        </Space>
      ),
    },
  ];

  const dataTable =
    data?.data?.map((item) => ({
      ...item,
      key: item._id,
    })) || [];

  useEffect(() => {
    const fetchSort = async () => {
      try {
        const res = await ProductService.getTypeSortSetting();

        if (res?.status === "OK") {
          setSortType(res.value);
          localStorage.setItem("productTypeSort", res.value);
        }
      } catch (error) {
        console.error("Không thể lấy cấu hình sắp xếp:", error);
      }
    };

    fetchSort();
  }, []);

  const handleChangeSort = async (value) => {
    setSortType(value);
    localStorage.setItem("productTypeSort", value);

    try {
      await ProductService.updateTypeSortSetting(value, user?.access_token);
    } catch (error) {
      message.error("Không thể cập nhật cách sắp xếp");
    }
  };

  return (
    <div>
      <h2>Quản lý loại sản phẩm</h2>

      <Button
        type="primary"
        icon={<PlusOutlined />}
        style={{ marginBottom: 20 }}
        onClick={() => setIsOpen(true)}
      >
        Thêm loại sản phẩm
      </Button>

      <Select
        value={sortType}
        style={{
          width: 180,
          marginBottom: 20,
          marginLeft: 20,
        }}
        onChange={handleChangeSort}
        options={[
          { value: "manual", label: "Thứ tự tùy chỉnh" },
          { value: "newest", label: "Mới nhất → Cũ nhất" },
          { value: "oldest", label: "Cũ nhất → Mới nhất" },
          { value: "az", label: "Tên A → Z" },
          { value: "za", label: "Tên Z → A" },
        ]}
      />

      <TableComponent
        handleDelteMany={handleDeleteManyTypes}
        columns={columns}
        data={dataTable}
        isLoading={isLoading}
        onRow={(record) => ({
          onClick: () => {
            setRowSelected(record._id);
          },
        })}
      />

      <Modal
        title="Thêm loại sản phẩm"
        open={isOpen}
        onCancel={handleCloseCreate}
        onOk={handleCreateType}
        okText="Tạo"
        cancelText="Hủy"
      >
        <Space direction="vertical" style={{ width: "100%" }} size="middle">
          <div>
            <div style={{ marginBottom: 8 }}>Tên loại sản phẩm</div>
            <Input
              value={typeName}
              onChange={(e) => setTypeName(e.target.value)}
              placeholder="Nhập loại sản phẩm"
            />
          </div>

          <div>
            <div style={{ marginBottom: 8 }}>Icon loại sản phẩm</div>
            <Upload
              accept="image/png,image/jpeg,image/webp"
              maxCount={1}
              showUploadList={false}
              beforeUpload={handleSelectCreateIcon}
            >
              <Button icon={<UploadOutlined />}>
                Tải icon lên
              </Button>
            </Upload>

            {iconFile && (
              <Space style={{ marginTop: 8 }}>
                <span>{iconFile.name}</span>
                <Button
                  type="link"
                  danger
                  onClick={() => setIconFile(null)}
                >
                  Xóa ảnh đã chọn
                </Button>
              </Space>
            )}
          </div>

          <div>
            <div style={{ marginBottom: 8 }}>Màu sắc</div>
            <ColorPicker
              value={color}
              showText
              onChange={(value) => setColor(value.toHexString())}
            />
          </div>
        </Space>
      </Modal>

      <Modal
        title="Chỉnh sửa loại sản phẩm"
        open={isEditOpen}
        onCancel={handleCloseEdit}
        onOk={handleUpdateType}
        okText="Lưu thay đổi"
        cancelText="Hủy"
      >
        <Space direction="vertical" style={{ width: "100%" }} size="middle">
          <div>
            <div style={{ marginBottom: 8 }}>Tên loại sản phẩm</div>
            <Input
              value={editTypeName}
              onChange={(e) => setEditTypeName(e.target.value)}
              placeholder="Nhập tên loại sản phẩm"
            />
          </div>

          <div>
            <div style={{ marginBottom: 8 }}>Icon hiện tại</div>

            {currentIconUrl && !editIconFile && (
              <Image
                src={currentIconUrl}
                alt="Current product type icon"
                width={48}
                height={48}
                style={{ objectFit: "contain" }}
              />
            )}

            {editIconFile && (
              <div style={{ marginBottom: 8 }}>
                Đã chọn ảnh mới: {editIconFile.name}
              </div>
            )}

            <Upload
              accept="image/png,image/jpeg,image/webp"
              maxCount={1}
              showUploadList={false}
              beforeUpload={handleSelectEditIcon}
            >
              <Button icon={<UploadOutlined />}>
                Thay đổi icon
              </Button>
            </Upload>

            {editIconFile && (
              <Button
                type="link"
                danger
                onClick={() => setEditIconFile(null)}
              >
                Hủy ảnh mới
              </Button>
            )}
          </div>

          <div>
            <div style={{ marginBottom: 8 }}>Màu sắc</div>
            <ColorPicker
              value={editColor}
              showText
              onChange={(value) =>
                setEditColor(value.toHexString())
              }
            />
          </div>
        </Space>
      </Modal>
    </div>
  );
};

export default AdminProductType;
