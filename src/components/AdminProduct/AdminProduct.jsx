import { Button, Form, Select, Space } from 'antd'
import { PlusOutlined, DeleteOutlined, EditOutlined, SearchOutlined } from '@ant-design/icons'
import React, { useRef } from 'react'
import { WrapperHeader, WrapperUploadFile } from './style'
import TableComponent from '../TableComponent/TableComponent'
import { useState } from 'react'
import InputComponent from '../InputComponent/InputComponent'
import { getBase64, renderOptions } from '../../utils'
import * as ProductService from '../../services/ProductService'
import { useMutationHooks } from '../../hooks/useMutationHook'
import Loading from '../../components/LoadingComponent/Loading'
import { useEffect } from 'react'
import * as message from '../../components/Message/Message'
import { useQuery } from '@tanstack/react-query'
import DrawerComponent from '../DrawerComponent/DrawerComponent'
import { useSelector } from 'react-redux'
import ModalComponent from '../ModalComponent/ModalComponent'
import ImportProductExcel from '../ImportExcelComponent/ImportExcelComponent'
import { Input } from 'antd'
import { ADMIN_QUERY_KEYS } from '../../services/AdminQueryCache'
const { TextArea } = Input

const AdminProduct = () => {
  const descriptionTemplate = `Loại card đồ họa:
Dung lượng RAM:
Ổ cứng:
Kích thước màn hình:
Công nghệ màn hình:
Pin:
Hệ điều hành:
Độ phân giải màn hình:
Loại CPU:
Cổng giao tiếp:`
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [rowSelected, setRowSelected] = useState('')
  const [isOpenDrawer, setIsOpenDrawer] = useState(false)
  const [isLoadingUpdate, setIsLoadingUpdate] = useState(false)
  const [isModalOpenDelete, setIsModalOpenDelete] = useState(false)
  const [imageMode, setImageMode] = useState('upload')
  const [imageModeDetails, setImageModeDetails] = useState('upload')
  const user = useSelector((state) => state?.user)
  const searchInput = useRef(null);
  const inittial = () => ({
    name: '',
    price: '',
    description: descriptionTemplate,
    rating: 0,
    image: '',
    type: '',
    brand: '',
    countInStock: '',
    newType: '',
    discount: '',
  })
  const [stateProduct, setStateProduct] = useState(inittial())
  const [stateProductDetails, setStateProductDetails] = useState(inittial())

  const [form] = Form.useForm();

  const mutationCreateType = useMutationHooks(
    (data) => ProductService.createProductType(data, user?.access_token)
  )

  const mutation = useMutationHooks(
    (data) => {
      const { name,
        price,
        description,
        rating,
        image,
        type,
        brand,
        countInStock, discount } = data
      const res = ProductService.createProduct({
        name,
        price,
        description,
        rating,
        image,
        type,
        brand,
        countInStock,
        discount
      }, user?.access_token)
      return res
    }
  )
  const mutationUpdate = useMutationHooks(
    (data) => {
      const { id,
        token,
        ...rests } = data
      const res = ProductService.updateProduct(
        id,
        token,
        { ...rests })
      return res
    },
  )

  const mutationDeleted = useMutationHooks(
    (data) => {
      const { id,
        token,
      } = data
      const res = ProductService.deleteProduct(
        id,
        token)
      return res
    },
  )

  const mutationDeletedMany = useMutationHooks(
    (data) => {
      const { token, ...ids
      } = data
      const res = ProductService.deleteManyProduct(
        ids,
        token)
      return res
    },
  )

  const getAllProducts = async () => {
    const res = await ProductService.getAllProduct()
    return res
  }

  const fetchGetDetailsProduct = async (rowSelected) => {
    const res = await ProductService.getDetailsProduct(rowSelected)
    if (res?.data) {
      const imageValue = res?.data?.image
      setImageModeDetails(
        imageValue?.startsWith('http') ? 'url' : 'upload'
      )
      setStateProductDetails({
        name: res?.data?.name,
        price: res?.data?.price,
        description: res?.data?.description,
        rating: res?.data?.rating,
        image: imageValue,
        type: typeof res?.data?.type === 'object'
          ? res?.data?.type?.type
          : res?.data?.type,
        brand: res?.data?.brand,
        countInStock: res?.data?.countInStock,
        discount: res?.data?.discount
      })
    }
    setIsLoadingUpdate(false)
  }

  useEffect(() => {
    if (!isModalOpen) {
      form.setFieldsValue(stateProductDetails)
    } else {
      form.setFieldsValue(inittial())
    }
  }, [form, stateProductDetails, isModalOpen])

  useEffect(() => {
    if (rowSelected && isOpenDrawer) {
      setIsLoadingUpdate(true)
      fetchGetDetailsProduct(rowSelected)
    }
  }, [rowSelected, isOpenDrawer])

  const handleDetailsProduct = () => {
    setIsOpenDrawer(true)
  }

  const handleDelteManyProducts = (ids) => {
    mutationDeletedMany.mutate({ ids: ids, token: user?.access_token }, {
      onSettled: () => {
        queryProduct.refetch()
      }
    })
  }

  const fetchAllTypeProduct = async () => {
    const res = await ProductService.getAllTypeProduct()
    return res
  }

  const { data, isLoading, isSuccess, isError } = mutation
  const { data: dataUpdated, isLoading: isLoadingUpdated, isSuccess: isSuccessUpdated, isError: isErrorUpdated } = mutationUpdate
  const { data: dataDeleted, isLoading: isLoadingDeleted, isSuccess: isSuccessDelected, isError: isErrorDeleted } = mutationDeleted
  const { data: dataDeletedMany, isLoading: isLoadingDeletedMany, isSuccess: isSuccessDelectedMany, isError: isErrorDeletedMany } = mutationDeletedMany


  const queryProduct = useQuery({ queryKey: ADMIN_QUERY_KEYS.products, queryFn: getAllProducts })
  const typeProduct = useQuery({ queryKey: ADMIN_QUERY_KEYS.typeProducts, queryFn: fetchAllTypeProduct })
  const { isLoading: isLoadingProducts, data: products } = queryProduct
  const renderAction = () => {
    return (
      <div>
        <DeleteOutlined style={{ color: 'red', fontSize: '30px', cursor: 'pointer' }} onClick={() => setIsModalOpenDelete(true)} />
        <EditOutlined style={{ color: 'orange', fontSize: '30px', cursor: 'pointer' }} onClick={handleDetailsProduct} />
      </div>
    )
  }

  const handleCreateType = () => {
    mutationCreateType.mutate(
      { type: newTypeName },
      {
        onSuccess: () => {
          message.success("Thêm loại sản phẩm thành công")
          setIsModalTypeOpen(false)
          setNewTypeName('')
          typeProduct.refetch()
        }
      }
    )
  }

  const handleSearch = (selectedKeys, confirm, dataIndex) => {
    confirm();
  };
  const handleReset = (clearFilters) => {
    clearFilters();
  };

  const getColumnSearchProps = (dataIndex) => ({
    filterDropdown: ({ setSelectedKeys, selectedKeys, confirm, clearFilters }) => (
      <div
        style={{
          padding: 8,
        }}
        onKeyDown={(e) => e.stopPropagation()}
      >
        <InputComponent
          ref={searchInput}
          placeholder={`Search ${dataIndex}`}
          value={selectedKeys[0]}
          onChange={(e) => setSelectedKeys(e.target.value ? [e.target.value] : [])}
          onPressEnter={() => handleSearch(selectedKeys, confirm, dataIndex)}
          style={{
            marginBottom: 8,
            display: 'block',
          }}
        />
        <Space>
          <Button
            type="primary"
            onClick={() => handleSearch(selectedKeys, confirm, dataIndex)}
            icon={<SearchOutlined />}
            size="small"
            style={{
              width: 90,
            }}
          >
            Search
          </Button>
          <Button
            onClick={() => clearFilters && handleReset(clearFilters)}
            size="small"
            style={{
              width: 90,
            }}
          >
            Reset
          </Button>
        </Space>
      </div>
    ),
    filterIcon: (filtered) => (
      <SearchOutlined
        style={{
          color: filtered ? '#1890ff' : undefined,
        }}
      />
    ),
    onFilter: (value, record) =>
      String(record[dataIndex] ?? '')
        .toLowerCase()
        .includes(value.toLowerCase()),
    onFilterDropdownOpenChange: (visible) => {
      if (visible) {
        setTimeout(() => searchInput.current?.select(), 100);
      }
    },
  });

  const columns = [
    {
      title: 'Tên',
      dataIndex: 'name',
      sorter: (a, b) => a.name.length - b.name.length,
      ...getColumnSearchProps('name')
    },
    {
      title: 'Giá',
      dataIndex: 'price',
      sorter: (a, b) => a.price - b.price,
      filters: [
        {
          text: '>= 50',
          value: '>=',
        },
        {
          text: '<= 50',
          value: '<=',
        }
      ],
      onFilter: (value, record) => {
        if (value === '>=') {
          return record.price >= 50
        }
        return record.price <= 50
      },
    },
    {
      title: 'Đánh giá',
      dataIndex: 'rating',
      sorter: (a, b) => a.rating - b.rating,
      filters: [
        {
          text: '>= 3',
          value: '>=',
        },
        {
          text: '<= 3',
          value: '<=',
        }
      ],
      onFilter: (value, record) => {
        if (value === '>=') {
          return Number(record.rating) >= 3
        }
        return Number(record.rating) <= 3
      },
    },
    {
      title: 'Tồn kho',
      dataIndex: 'countInStock',
      sorter: (a, b) => a.countInStock - b.countInStock,
    },
    {
      title: 'Loại',
      dataIndex: 'type',
      render: (type) => String(type || '')
    },
    {
      title: 'Nhãn hiệu',
      dataIndex: 'brand',
    },
    {
      title: 'Giảm giá (%)',
      dataIndex: 'discount',
      sorter: (a, b) => a.discount - b.discount,
    },
    {
      title: 'Ảnh',
      dataIndex: 'image',
      render: (image) => (
        <img
          src={image}
          alt="product"
          style={{
            width: '50px',
            height: '50px',
            objectFit: 'cover',
            borderRadius: '6px'
          }}
        />
      )
    },
    {
      title: 'Mô tả',
      dataIndex: 'description',
      render: (text) => (
        <span>{text?.length > 50 ? text.slice(0, 50) + '...' : text}</span>
      )
    },
    {
      title: 'Ngày thêm',
      dataIndex: 'createdAt',
      sorter: (a, b) => new Date(a.createdAt) - new Date(b.createdAt),
      render: (date) => date ? new Date(date).toLocaleDateString('vi-VN') : ''
    },
    {
      title: 'Thao tác',
      dataIndex: 'action',
      render: renderAction
    },
  ];

  const dataTable = Array.isArray(products?.data)
    ? products.data.map((product) => ({
        key: product._id,
        name: product.name,
        price: product.price,
        rating: product.rating,
        countInStock: product.countInStock,
        brand: product.brand,
        discount: product.discount,
        description: product.description,
        image: product.image,
        createdAt: product.createdAt,
        type:
          typeof product.type === 'object'
            ? product.type.type
            : product.type
      }))
    : []

  useEffect(() => {
    if (isSuccess && data?.status === 'OK') {
      message.success()
      handleCancel()
    } else if (isError) {
      message.error()
    }
  }, [isSuccess])

  useEffect(() => {
    if (isSuccessDelectedMany && dataDeletedMany?.status === 'OK') {
      message.success()
    } else if (isErrorDeletedMany) {
      message.error()
    }
  }, [isSuccessDelectedMany])

  useEffect(() => {
    if (isSuccessDelected && dataDeleted?.status === 'OK') {
      message.success()
      handleCancelDelete()
    } else if (isErrorDeleted) {
      message.error()
    }
  }, [isSuccessDelected])

  const handleCloseDrawer = () => {
    setIsOpenDrawer(false);
    setImageModeDetails('upload')
    setStateProductDetails(inittial())
    form.resetFields()
  };

  useEffect(() => {
    if (isSuccessUpdated && dataUpdated?.status === 'OK') {
      message.success('Cập nhật thành công')
      handleCloseDrawer()
    } else if (isErrorUpdated) {
      message.error()
    }
  }, [isSuccessUpdated])

  useEffect(() => {
    if (isSuccessUpdated && dataUpdated?.status === 'OK') {
      message.success()
      handleCloseDrawer()
    } else if (isErrorUpdated) {
      message.error()
    }
  }, [isSuccessUpdated])

  const handleCancelDelete = () => {
    setIsModalOpenDelete(false)
  }

  const handleDeleteProduct = () => {
    mutationDeleted.mutate({ id: rowSelected, token: user?.access_token }, {
      onSettled: () => {
        queryProduct.refetch()
      }
    })
  }

  const handleCancel = () => {
    setIsModalOpen(false);
    setStateProduct(inittial())
    form.resetFields()
  };

  const onFinish = () => {
    const params = {
      name: stateProduct.name,
      price: stateProduct.price,
      description: stateProduct.description,
      rating: stateProduct.rating,
      image: stateProduct.image,
      type: stateProduct.type === 'add_type' ? stateProduct.newType : stateProduct.type,
      brand: stateProduct.brand,
      countInStock: stateProduct.countInStock,
      discount: stateProduct.discount
    }
    mutation.mutate(params, {
      onSettled: () => {
        queryProduct.refetch()
      }
    })
  }

  const handleOnchange = (e) => {
    setStateProduct({
      ...stateProduct,
      [e.target.name]: e.target.value
    })
  }

  const handleOnchangeDetails = (e) => {
    setStateProductDetails({
      ...stateProductDetails,
      [e.target.name]: e.target.value
    })
  }

  const handleValuesChange = (changedValues, allValues) => {
    setStateProduct((prev) => ({ ...prev, ...changedValues }));
  }

  const handleValuesChangeDetails = (changedValues, allValues) => {
    setStateProductDetails((prev) => ({ ...prev, ...changedValues }));
  }

  const handleOnchangeAvatar = async ({ fileList }) => {
    const file = fileList[0]
    if (!file.url && !file.preview) {
      file.preview = await getBase64(file.originFileObj);
    }
    setStateProduct({
      ...stateProduct,
      image: file.preview
    })
    form.setFieldsValue({ image: file.preview })
  }

  const handleOnchangeAvatarDetails = async ({ fileList }) => {
    const file = fileList[0]
    if (!file.url && !file.preview) {
      file.preview = await getBase64(file.originFileObj);
    }
    setStateProductDetails({
      ...stateProductDetails,
      image: file.preview
    })
  }
  const onUpdateProduct = () => {
    mutationUpdate.mutate({ id: rowSelected, token: user?.access_token, ...stateProductDetails, type: stateProductDetails.type === 'add_type' ? stateProductDetails.newType : stateProductDetails.type }, {
      onSettled: () => {
        queryProduct.refetch()
      }
    })
  }

  const handleChangeSelect = (value) => {
    setStateProduct({
      ...stateProduct,
      type: value
    })
  }

  const handleChangeSelectDetails = (value) => {
    setStateProductDetails({
      ...stateProductDetails,
      type: value
    })
  }

  return (
    <div>
      <WrapperHeader>Quản lý sản phẩm</WrapperHeader>
      <ImportProductExcel
        token={user?.access_token}
        onSuccess={() => queryProduct.refetch()}
      />
      <div style={{ marginTop: '10px' }}>
        <Button
          style={{ height: '150px', width: '150px', borderRadius: '6px', borderStyle: 'dashed' }}
          onClick={() => {
            setIsModalOpen(true)
            setStateProduct(inittial())
          }}
        >
          <PlusOutlined style={{ fontSize: '60px' }} />
        </Button>
      </div>
      <div style={{ marginTop: '20px' }}>
        <TableComponent handleDelteMany={handleDelteManyProducts} columns={columns} isLoading={isLoadingProducts} data={dataTable} onRow={(record, rowIndex) => {
          return {
            onClick: event => {
              setRowSelected(record.key)
            }
          };
        }} />
      </div>
      <ModalComponent forceRender title="Tạo sản phẩm" open={isModalOpen} onCancel={handleCancel} footer={null}>
        <Loading isLoading={isLoading}>
          <Form
            name="basic"
            labelCol={{ span: 6 }}
            wrapperCol={{ span: 18 }}
            onFinish={onFinish}
            autoComplete="on"
            form={form}
            onValuesChange={handleValuesChange}
          >
            <Form.Item
              label="Tên sản phẩm"
              name="name"
              rules={[{ required: true, message: 'Vui lòng nhập tên sản phẩm!' }]}
            >
              <InputComponent value={stateProduct['name']} onChange={handleOnchange} name="name" />
            </Form.Item>

            <Form.Item
              label="Loại sản phẩm"
              name="type"
              rules={[{ required: true, message: 'Vui lòng chọn loại sản phẩm!' }]}
            >
              <Select
                name="type"
                value={stateProduct.type}
                onChange={handleChangeSelect}
                options={renderOptions(typeProduct?.data?.data)}
              />
            </Form.Item>
            {stateProduct.type === 'add_type' && (
              <Form.Item
                label='Loại mới'
                name="newType"
                rules={[{ required: true, message: 'Vui lòng nhập loại sản phẩm mới!' }]}
              >
                <InputComponent value={stateProduct.newType} onChange={handleOnchange} name="newType" />
              </Form.Item>
            )}
            <Form.Item
              label="Nhãn hiệu"
              name="brand"
              rules={[{ required: true, message: 'Vui lòng nhập nhãn hiệu!' }]}
            >
              <InputComponent value={stateProduct.brand} onChange={handleOnchange} name="brand" />
            </Form.Item>
            <Form.Item
              label="Số hàng tồn kho"
              name="countInStock"
              rules={[{ required: true, message: 'Vui lòng nhập số lượng hàng tồn kho!' }]}
            >
              <InputComponent value={stateProduct.countInStock} onChange={handleOnchange} name="countInStock" />
            </Form.Item>
            <Form.Item
              label="Giá"
              name="price"
              rules={[{ required: true, message: 'Vui lòng nhập giá sản phẩm!' }]}
            >
              <InputComponent value={stateProduct.price} onChange={handleOnchange} name="price" />
            </Form.Item>
            <Form.Item
              label="Mô tả"
              name="description"
              rules={[{ required: true, message: 'Vui lòng nhập mô tả sản phẩm!' }]}
            >
              <TextArea
                rows={6}
                value={stateProduct.description}
                onChange={handleOnchange}
                name="description"
                placeholder={`CPU:
RAM:
Ổ cứng:
Màn hình:
Độ phân giải:
...`}
              />
            </Form.Item>

            <Form.Item
              label="Giảm giá (%)"
              name="discount"
              rules={[{ required: true, message: 'Vui lòng nhập phần trăm giảm giá!' }]}
            >
              <InputComponent value={stateProduct.discount} onChange={handleOnchange} name="discount" />
            </Form.Item>
            <Form.Item label="Phương thức:">
              <Select
                value={imageMode}
                onChange={(val) => {
                  setImageMode(val)
                  form.setFieldsValue({ image: '' })
                  setStateProduct({ ...stateProduct, image: '' })
                }}
                options={[
                  { value: 'upload', label: 'Upload file' },
                  { value: 'url', label: 'Nhập link ảnh' }
                ]}
              />
            </Form.Item>
            <Form.Item
              label="Ảnh"
              name="image"
              rules={[
                {
                  required: true,
                  message: 'Vui lòng nhập file hoặc link ảnh!'
                },
              ]}
            >
              {imageMode === 'upload' ? (
                <WrapperUploadFile onChange={handleOnchangeAvatar} maxCount={1}>
                  <Button>Select File</Button>
                </WrapperUploadFile>
              ) : (
                <InputComponent
                  name="image"
                  value={stateProduct.image}
                  onChange={handleOnchange}
                  placeholder="https://example.com/image.jpg"
                />
              )}
            </Form.Item>
            {stateProduct?.image && (
              <img
                src={stateProduct.image}
                alt="preview"
                style={{
                  height: 60,
                  width: 60,
                  borderRadius: '50%',
                  objectFit: 'cover',
                  marginTop: 10,
                  marginLeft: 120
                }}
              />
            )}
            <Form.Item wrapperCol={{ offset: 20, span: 16 }}>
              <Button type="primary" htmlType="submit">
                Lưu
              </Button>
            </Form.Item>
          </Form>
        </Loading>
      </ModalComponent>
      <DrawerComponent title='Chi tiết sản phẩm' isOpen={isOpenDrawer} onClose={() => setIsOpenDrawer(false)} width="90%">
        <Loading isLoading={isLoadingUpdate || isLoadingUpdated}>
          <Form
            name="basic"
            labelCol={{ span: 2 }}
            wrapperCol={{ span: 22 }}
            onFinish={onUpdateProduct}
            autoComplete="on"
            form={form}
            onValuesChange={handleValuesChangeDetails}
          >
            <Form.Item
              label="Tên sản phẩm"
              name="name"
              rules={[{ required: true, message: 'Vui lòng nhập tên sản phẩm!' }]}
            >
              <InputComponent value={stateProductDetails['name']} onChange={handleOnchangeDetails} name="name" />
            </Form.Item>

            <Form.Item
              label="Loại"
              name="type"
              rules={[{ required: true, message: 'Vui lòng chọn loại sản phẩm!' }]}
            >
              <Select
                name="type"
                value={stateProductDetails.type}
                onChange={handleChangeSelectDetails}
                options={renderOptions(typeProduct?.data?.data)}
              />
            </Form.Item>
            {stateProductDetails.type === 'add_type' && (
              <Form.Item
                label='Loại mới'
                name="newType"
                rules={[{ required: true, message: 'Vui lòng nhập loại sản phẩm mới!' }]}
              >
                <InputComponent value={stateProductDetails.newType} onChange={handleOnchangeDetails} name="newType" />
              </Form.Item>
            )}
            <Form.Item
              label="Nhãn hiệu"
              name="brand"
              rules={[{ required: true, message: 'Vui lòng nhập nhãn hiệu!' }]}
            >
              <InputComponent value={stateProductDetails.brand} onChange={handleOnchangeDetails} name="brand" />
            </Form.Item>
            <Form.Item
              label="Số hàng tồn kho"
              name="countInStock"
              rules={[{ required: true, message: 'Vui lòng nhập số hàng tồn kho!' }]}
            >
              <InputComponent value={stateProductDetails.countInStock} onChange={handleOnchangeDetails} name="countInStock" />
            </Form.Item>
            <Form.Item
              label="Giá"
              name="price"
              rules={[{ required: true, message: 'Vui lòng nhập giá sản phẩm!' }]}
            >
              <InputComponent value={stateProductDetails.price} onChange={handleOnchangeDetails} name="price" />
            </Form.Item>
            <Form.Item
              label="Mô tả"
              name="description"
              rules={[{ required: true, message: 'Vui lòng nhập mô tả sản phẩm!' }]}
            >
              <TextArea
                rows={6}
                value={stateProductDetails.description}
                onChange={handleOnchangeDetails}
                name="description"
              />
            </Form.Item>

            <Form.Item
              label="Giảm giá (%)"
              name="discount"
              rules={[{ required: true, message: 'Vui lòng nhập phần trăm giảm giá!' }]}
            >
              <InputComponent value={stateProductDetails.discount} onChange={handleOnchangeDetails} name="discount" />
            </Form.Item>
            <Form.Item label="Phương thức:">
              <Select
                value={imageModeDetails}
                onChange={(val) => {
                  setImageModeDetails(val)
                  form.setFieldsValue({ image: '' })
                  setStateProductDetails({ ...stateProductDetails, image: '' })
                }}
                options={[
                  { value: 'upload', label: 'Upload file' },
                  { value: 'url', label: 'Nhập link ảnh' }
                ]}
              />
            </Form.Item>
            <Form.Item
              label="Ảnh"
              name="image"
              rules={[
                {
                  required: true,
                  message: 'Vui lòng nhập file hoặc link ảnh!'
                },
              ]}
            >
              {imageModeDetails === 'upload' ? (
                <WrapperUploadFile onChange={handleOnchangeAvatarDetails} maxCount={1}>
                  <Button>Select File</Button>
                </WrapperUploadFile>
              ) : (
                <InputComponent
                  name="image"
                  value={stateProductDetails.image}
                  onChange={handleOnchangeDetails}
                  placeholder="https://example.com/image.jpg"
                />
              )}
            </Form.Item>
            {stateProductDetails?.image && (
              <img
                src={stateProductDetails.image}
                alt="preview"
                style={{
                  height: 60,
                  width: 60,
                  borderRadius: '50%',
                  objectFit: 'cover',
                  marginLeft: 120,
                  marginTop: 10
                }}
              />
            )}
            <Form.Item wrapperCol={{ offset: 20, span: 16 }}>
              <Button type="primary" htmlType="submit">
                Xác nhận
              </Button>
            </Form.Item>
          </Form>
        </Loading>
      </DrawerComponent>
      <ModalComponent title="Xóa sản phẩm" open={isModalOpenDelete} onCancel={handleCancelDelete} onOk={handleDeleteProduct}>
        <Loading isLoading={isLoadingDeleted}>
          <div>Bạn có chắc xóa sản phẩm này không?</div>
        </Loading>
      </ModalComponent>
    </div>
  )
}

export default AdminProduct