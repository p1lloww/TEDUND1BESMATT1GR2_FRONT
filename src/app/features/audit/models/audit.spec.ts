import { AuditLog, entityLabel, operationLabel, valueChanges } from './audit';

function log(previousValues: Record<string, string>, newValues: Record<string, string>): AuditLog {
  return {
    id: 'log-1',
    occurredAt: '2026-10-12T18:10:04-03:00',
    actorAccountId: 'acc-1',
    operationType: 'UPDATE',
    entityType: 'Institution',
    entityId: 'ies-1',
    previousValues,
    newValues,
  };
}

describe('valueChanges', () => {
  it('should put previous and new values side by side and mark what changed', () => {
    const changes = valueChanges(
      log({ name: 'UCSal', status: 'ACTIVE' }, { name: 'UCSal', status: 'INACTIVE' }),
    );

    expect(changes).toEqual([
      { field: 'name', label: 'Nome', previous: 'UCSal', current: 'UCSal', changed: false },
      {
        field: 'status',
        label: 'Situação',
        previous: 'ACTIVE',
        current: 'INACTIVE',
        changed: true,
      },
    ]);
  });

  it('should leave the previous side empty on an inclusion', () => {
    expect(valueChanges(log({}, { acronym: 'UCSAL' }))).toEqual([
      { field: 'acronym', label: 'Sigla', previous: '', current: 'UCSAL', changed: true },
    ]);
  });

  it('should keep a field that exists only in the previous values', () => {
    expect(valueChanges(log({ reason: 'Reforma' }, {}))).toEqual([
      { field: 'reason', label: 'Motivo', previous: 'Reforma', current: '', changed: true },
    ]);
  });

  it('should show a field it does not know by the name the back-end gave', () => {
    expect(valueChanges(log({}, { reviewedByProfessorId: 'prof-1' }))[0].label).toBe(
      'reviewedByProfessorId',
    );
  });

  it('should be empty when the record has no values', () => {
    expect(valueChanges(log({}, {}))).toEqual([]);
  });
});

describe('labels', () => {
  it('should name the operations as the requirements do (RF021)', () => {
    expect(operationLabel('AUTHENTICATION')).toBe('Autenticação');
    expect(operationLabel('CREATE')).toBe('Inclusão');
    expect(operationLabel('UPDATE')).toBe('Alteração');
    expect(operationLabel('DEACTIVATE')).toBe('Inativação');
    expect(operationLabel('APPROVE')).toBe('Aprovação');
    expect(operationLabel('REJECT')).toBe('Reprovação');
  });

  it('should translate the entities it knows and keep the others', () => {
    expect(entityLabel('Institution')).toBe('IES');
    expect(entityLabel('UserAccount')).toBe('Conta de usuário');
    expect(entityLabel('SomethingNew')).toBe('SomethingNew');
  });
});
