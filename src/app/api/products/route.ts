import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import {
  getProducts,
  createProduct,
  updateProduct,
  deleteProduct,
} from '@/app/(admin)/product/services/product.service';
import { getSessionByToken, type SessionData } from '@/services/auth.service';
import { logger } from '@/lib/logger';
import { redis } from '@/lib/redis';
import { ROLES } from '@/lib/constant';

async function resolveSession(): Promise<SessionData | null> {
  const token = (await cookies()).get('auth_token')?.value ?? null;
  return getSessionByToken(token, { cache: redis });
}

function guardRole(session: SessionData | null, location: string): NextResponse | null {
  if (!session) {
    return NextResponse.json({ error: 'Unauthorized. Please log in first.' }, { status: 401 });
  }
  if (session.role === 'USER') {
    logger.warn(`Access denied: USER role attempted to access ${location}`, { location });
    return NextResponse.json({ error: 'Forbidden. USER role can only view products.' }, { status: 403 });
  }
  return null;
}

export async function GET() {
  try {
    const session = await resolveSession();
    const branchId = session && session.role !== ROLES.SUPERADMIN ? session.branchId : null;
    const data = await getProducts(branchId);
    return NextResponse.json(data);
  } catch (error) {
    await logger.error('DATABASE DOWN! Failed to fetch product data from PostgreSQL', error, {
      location: 'api/products -> GET',
    });
    return NextResponse.json({ error: 'Failed to load product data' }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const session = await resolveSession();
    const guard = guardRole(session, 'api/products -> POST');
    if (guard) return guard;

    const body = await request.json();
    const branchId = session!.role !== ROLES.SUPERADMIN ? session!.branchId : (body.branchId ?? null);
    const newProduct = await createProduct({ ...body, branchId });
    return NextResponse.json(newProduct, { status: 201 });
  } catch (error) {
    await logger.error('Failed to save new product to database', error, {
      location: 'api/products -> POST',
    });
    return NextResponse.json({ error: 'Failed to save product to database' }, { status: 500 });
  }
}

export async function PUT(request: Request) {
  try {
    const session = await resolveSession();
    const guard = guardRole(session, 'api/products -> PUT');
    if (guard) return guard;

    const body = await request.json();
    const { id, ...inputData } = body;

    if (!id) {
      return NextResponse.json({ error: 'Product ID is required' }, { status: 400 });
    }

    const updatedProduct = await updateProduct(id, inputData);
    return NextResponse.json(updatedProduct, { status: 200 });
  } catch (error) {
    await logger.error('Failed to update product via API', error, {
      location: 'api/products -> PUT',
    });
    return NextResponse.json({ error: 'Failed to update product in database' }, { status: 500 });
  }
}

export async function DELETE(request: Request) {
  try {
    const session = await resolveSession();
    const guard = guardRole(session, 'api/products -> DELETE');
    if (guard) return guard;

    const { searchParams } = new URL(request.url);
    const id = searchParams.get('id');

    if (!id) {
      return NextResponse.json({ error: 'Product ID is required' }, { status: 400 });
    }

    const deletedProduct = await deleteProduct(id);
    return NextResponse.json({ message: 'Product deleted successfully', product: deletedProduct }, { status: 200 });
  } catch (error) {
    await logger.error('Failed to delete product via API', error, {
      location: 'api/products -> DELETE',
      payload: { urlParams: request.url },
    });
    return NextResponse.json({ error: 'Failed to delete product from database' }, { status: 500 });
  }
}
