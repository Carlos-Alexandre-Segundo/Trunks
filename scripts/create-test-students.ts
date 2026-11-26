import assert from 'node:assert/strict';
import { randomInt } from 'node:crypto';
import nextEnv from '@next/env';
import { PrismaClient } from '@prisma/client';
import { registrationData } from '../src/server/registration.ts';

nextEnv.loadEnvConfig(process.cwd());
const db = new PrismaClient();
const names = [
  'Ana Silva',
  'Bruno Costa',
  'Camila Santos',
  'Diego Lima',
  'Elisa Rocha',
  'Felipe Alves',
  'Gabriela Souza',
  'Henrique Melo',
  'Isabela Ribeiro',
  'Lucas Oliveira',
];

function testCpf() {
  let cpf = String(randomInt(100000000, 1000000000));
  for (const length of [9, 10]) {
    const sum = [...cpf].reduce(
      (total, digit, index) => total + Number(digit) * (length + 1 - index),
      0,
    );
    cpf += String(((sum * 10) % 11) % 10);
  }
  return cpf;
}

try {
  const result = await db.$transaction(async (tx) => {
    assert.ok(await tx.role.findUnique({ where: { name: 'ALUNO' } }), 'Perfil ALUNO ausente.');
    let created = 0;
    let skipped = 0;
    for (const [index, name] of names.entries()) {
      const email = `trunks-teste-aluno-${index + 1}@example.invalid`;
      if (await tx.user.findUnique({ where: { email }, select: { id: true } })) {
        skipped++;
        continue;
      }
      let cpf = testCpf();
      while (await tx.user.findUnique({ where: { cpf }, select: { id: true } })) cpf = testCpf();
      const data = registrationData({
        name: `[TESTE] ${name}`,
        cpf,
        email,
        contact: `690000000${String(index + 1).padStart(2, '0')}`,
        consent: true,
      });
      await tx.user.create({ data, select: { id: true } });
      created++;
    }
    return { created, skipped };
  });
  const students = await db.user.findMany({
    select: { name: true },
    where: {
      email: { in: names.map((_, index) => `trunks-teste-aluno-${index + 1}@example.invalid`) },
      roleName: 'ALUNO',
    },
  });
  const total = students.filter((student) => student.name.startsWith('[TESTE]')).length;
  assert.equal(total, names.length, 'Confira os registros de teste existentes.');
  console.log(JSON.stringify({ ...result, verifiedTestStudents: total, emailsSent: 0 }));
} finally {
  await db.$disconnect();
}
