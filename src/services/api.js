import axios from 'axios'
import { API_BASE_URL, STORAGE_KEYS } from '../config/apiConfig'

export const api = axios.create({
  baseURL: API_BASE_URL,
  timeout: 10000
})

api.interceptors.request.use((config) => {
  const token = localStorage.getItem(STORAGE_KEYS.TOKEN)
  if (token) {
    config.headers.Authorization = `Bearer ${token}`
  }
  return config
})

export async function apiRequest(endpoint, options = {}) {
  const { method = 'GET', body, headers, ...rest } = options

  const urlLimpia =
    endpoint.startsWith(`${API_BASE_URL}/`) || endpoint === API_BASE_URL
      ? endpoint.slice(API_BASE_URL.length)
      : endpoint

  try {
    const respuesta = await api({
      url: urlLimpia,
      method,
      data: body ? (typeof body === 'string' ? JSON.parse(body) : body) : undefined,
      headers,
      ...rest
    })
    return respuesta.data
  } catch (error) {
    const mensaje =
      error.response?.data?.mensaje ||
      error.response?.data?.error ||
      error.message ||
      'Error en la solicitud'
    throw new Error(mensaje)
  }
}