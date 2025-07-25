import { Component, OnInit, ViewChild, EventEmitter, Output } from '@angular/core';
import { AlunosService } from '../services/alunos.service';
import { ActivatedRoute, Router } from '@angular/router';
import { MatTable, MatTableDataSource } from '@angular/material/table';
import { MatSnackBar } from '@angular/material/snack-bar';
import { ChangeDetectorRef } from '@angular/core';
import { Aluno } from '../model/aluno';
import { catchError, tap } from 'rxjs/operators';
import { of } from 'rxjs';

@Component({
  selector: 'app-alunos',
  templateUrl: './alunos.component.html',
  styleUrls: ['./alunos.component.css'],
  standalone: false
})
export class AlunosComponent implements OnInit {
  public lista: Aluno[] = [];
  public dataSource: MatTableDataSource<Aluno>;
  readonly displayedColumns = [
    'nome', 'dataVencimento', 'email', 'dataNascimento',
    'telefone', 'rg', 'cpf', 'rua', 'numero', 'bairro',
    'cep', 'cidade', 'estado', 'actions'
  ];

  @Output() delete = new EventEmitter<Aluno>();
  @ViewChild(MatTable) table!: MatTable<any>;

  constructor(
    private alunosService: AlunosService,
    private router: Router,
    private route: ActivatedRoute,
    private cdr: ChangeDetectorRef,
    private snackBar: MatSnackBar
  ) {
    this.dataSource = new MatTableDataSource(this.lista);
  }

  ngOnInit(): void {
    // Subscribe to BehaviorSubject to keep the UI updated
    this.alunosService.alunos$.subscribe((alunos: Aluno[]) => {
      this.lista = alunos;
      this.dataSource.data = alunos;
    });

    // Initial fetch of alunos
    this.alunosService.requisitarAlunos().pipe(
      tap((res: Aluno[]) => {
        this.lista = res;
        this.dataSource.data = res;
      }),
      catchError((err: any) => {
        console.error('Erro ao requisitar alunos:', err);
        return of([]);
      })
    ).subscribe();
  }

  onAdd(): void {
    this.router.navigate(['new'], { relativeTo: this.route });
  }

  onEdit(aluno: Aluno): void {
    if (aluno && aluno.id) {
      this.router.navigate(['edit', aluno.id], { relativeTo: this.route });
    } else {
      console.error('Aluno não encontrado ou sem id');
    }
  }

  simplifica(texto: string, n: number): string {
    return texto.length > n ? texto.substring(0, n) + "..." : texto;
  }

  onDelete(aluno: Aluno): void {
    if (!confirm('Tem certeza que deseja deletar este aluno?')) return;

    this.alunosService.deletarAluno(aluno.id).pipe(
      catchError((error) => {
        console.error('Erro ao deletar aluno:', error);
        this.snackBar.open('Erro ao deletar aluno.', '', { duration: 5000 });
        return of(null);
      })
    ).subscribe({
      next: () => {
        this.lista = this.lista.filter(a => a.id !== aluno.id);
        this.dataSource.data = [...this.lista];

        if (this.table) {
          this.table.renderRows();
        }

        this.cdr.detectChanges();
        this.snackBar.open('Aluno deletado com sucesso!', '', { duration: 5000 });
      },
      error: (err) => {
        console.error('Erro na subscrição:', err);
      }
    });
  }

  // Valida CPF para exibir o ícone de aviso na tabela
  isCpfValido(cpf: string): boolean {
    const digitos = (cpf ?? '').replace(/\D+/g, '');
    if (digitos.length !== 11) return false;
    let soma = 0;
    for (let i = 0; i < 9; i++) soma += Number(digitos[i]) * (10 - i);
    let d1 = 11 - (soma % 11);
    if (d1 > 9) d1 = 0;
    soma = 0;
    for (let i = 0; i < 10; i++) soma += Number(digitos[i]) * (11 - i);
    let d2 = 11 - (soma % 11);
    if (d2 > 9) d2 = 0;
    return d1 === Number(digitos[9]) && d2 === Number(digitos[10]);
  }
}
