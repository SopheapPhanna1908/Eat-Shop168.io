
import { NextRequest, NextResponse } from 'next/server';
import { promises as fs } from 'fs';
import path from 'path';

const dataFilePath = path.join(process.cwd(), 'data', 'categories.json');

async function readData() {
  try {
    const fileContent = await fs.readFile(dataFilePath, 'utf-8');
    return JSON.parse(fileContent);
  } catch (error: any) {
    if (error.code === 'ENOENT') {
      return [];
    }
    throw error;
  }
}

async function writeData(data: any) {
  await fs.writeFile(dataFilePath, JSON.stringify(data, null, 2));
}

export async function GET() {
  try {
    const data = await readData();
    return NextResponse.json(data);
  } catch (error) {
    return NextResponse.json({ error: 'Failed to read data' }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const data = await readData();
    const body = await request.json();
    const newCategory = body.category;
    if (!newCategory) {
      return NextResponse.json({ error: 'Category name is required' }, { status: 400 });
    }
    data.push(newCategory);
    await writeData(data);
    return NextResponse.json(newCategory);
  } catch (error) {
    return NextResponse.json({ error: 'Failed to create category' }, { status: 500 });
  }
}

export async function PUT(request: NextRequest) {
  try {
    let data = await readData();
    const body = await request.json();
    const { oldName, newName } = body;

    if (!oldName || !newName) {
      return NextResponse.json({ error: 'Old and new category names are required' }, { status: 400 });
    }

    const itemIndex = data.findIndex((category: string) => category === oldName);

    if (itemIndex === -1) {
      return NextResponse.json({ error: 'Category not found' }, { status: 404 });
    }

    data[itemIndex] = newName;
    await writeData(data);
    return NextResponse.json(data[itemIndex]);
  } catch (error) {
    return NextResponse.json({ error: 'Failed to update category' }, { status: 500 });
  }
}

export async function DELETE(request: NextRequest) {
  try {
    let data = await readData();
    const body = await request.json();
    const { categoryName } = body;

    if (!categoryName) {
      return NextResponse.json({ error: 'Category name is required' }, { status: 400 });
    }

    const newData = data.filter((category: string) => category !== categoryName);
    await writeData(newData);
    return NextResponse.json({ success: true });
  } catch (error) {
    return NextResponse.json({ error: 'Failed to delete category' }, { status: 500 });
  }
}
