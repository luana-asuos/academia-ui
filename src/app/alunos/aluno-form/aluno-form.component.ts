import { Component, OnInit } from '@angular/core';
import { FormBuilder, FormGroup, AbstractControl, ValidationErrors } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { MatSnackBar } from '@angular/material/snack-bar';
import { AlunosService } from '../services/alunos.service';
import { Aluno } from '../model/aluno';

// Validador de CPF em TypeScript, reproduce a lógica Java
function cpfTsValidador(control: AbstractControl): ValidationErrors | null {
  const digitos = (control.value ?? '').toString().replace(/\D+/g, '');
  if (digitos.length !== 11) {
    return { cpfInvalido: true };
  }

  let soma = 0;
  for (let i = 0; i < 9; i++) {
    soma += Number(digitos[i]) * (10 - i);
  }
  let d1 = 11 - (soma % 11);
  if (d1 > 9) d1 = 0;

  soma = 0;
  for (let i = 0; i < 10; i++) {
    soma += Number(digitos[i]) * (11 - i);
  }
  let d2 = 11 - (soma % 11);
  if (d2 > 9) d2 = 0;

  const valido = d1 === Number(digitos[9]) && d2 === Number(digitos[10]);
  return valido ? null : { cpfInvalido: true };
}

@Component({
  selector: 'app-aluno-form',
  templateUrl: './aluno-form.component.html',
  styleUrls: ['./aluno-form.component.css'],
  standalone: false
})
export class AlunoFormComponent implements OnInit {
  form: FormGroup;
  alunoId: string | null = null;

  constructor(
    private formBuilder: FormBuilder,
    private router: Router,
    private route: ActivatedRoute,
    private service: AlunosService,
    private snackBar: MatSnackBar
  ) {
    this.form = this.formBuilder.group({
      nome: [null],
      dataNascimento: [null],
      telefone: [null],
      email: [null],
      rg: [null],
      cpf: [null, [cpfTsValidador]],               // <— aplica o validador aqui
      dataVencimento: [null],
      enderecoModel: this.formBuilder.group({
        rua: [null],
        numero: [null],
        bairro: [null],
        cep: [null],
        cidade: [null],
        estado: [null]
      })
    });
  }

  ngOnInit(): void {
    this.route.data.subscribe(({ aluno }) => {
      if (aluno) {
        this.alunoId = aluno.id;
        this.form.patchValue(aluno);
      }
    });
  }

  loadAlunoData(): void {
    if (this.alunoId) {
      this.service.loadById(this.alunoId).subscribe({
        next: (aluno: Aluno) => {
          this.form.patchValue(aluno);
        },
        error: (error) => {
          console.error('Erro ao carregar os dados do aluno', error);
          this.snackBar.open('Erro ao carregar os dados do aluno.', '', { duration: 5000 });
        }
      });
    } else {
      console.error('ID do aluno não está disponível');
      this.snackBar.open('ID do aluno não está disponível.', '', { duration: 5000 });
    }
  }

  onSubmit(): void {
    const aluno = {
      id: this.form.value.id,
      nome: this.form.value.nome,
      dataNascimento: this.form.value.dataNascimento,
      telefone: this.form.value.telefone,
      email: this.form.value.email,
      rg: this.form.value.rg,
      cpf: this.form.value.cpf,
      dataVencimento: this.form.value.dataVencimento,
      enderecoModel: {
        rua: this.form.value.enderecoModel.rua,
        numero: this.form.value.enderecoModel.numero,
        bairro: this.form.value.enderecoModel.bairro,
        cep: this.form.value.enderecoModel.cep,
        cidade: this.form.value.enderecoModel.cidade,
        estado: this.form.value.enderecoModel.estado,
      },
    };

    // assume que todos podem salvar; o ícone de aviso já sinaliza CPF inválido
    if (this.alunoId) {
      this.service.editarAluno({ id: this.alunoId, ...this.form.value }).subscribe({
        next: () => {
          this.snackBar.open('Aluno atualizado com sucesso!', '', { duration: 5000 });
          this.router.navigate(['']);
        },
        error: (error) => {
          console.error('Erro ao atualizar aluno', error);
          this.snackBar.open('Erro ao salvar aluno.', '', { duration: 5000 });
        },
      });
    } else {
      this.service.adicionarAluno(aluno).subscribe({
        next: () => {
          this.snackBar.open('Aluno adicionado com sucesso!', '', { duration: 5000 });
          this.router.navigate(['']);
        },
        error: (error) => {
          console.error('Erro ao salvar aluno', error);
          this.snackBar.open('Erro ao salvar aluno.', '', { duration: 5000 });
        },
      });
    }
  }

  onCancel(): void {
    this.router.navigate([''], { relativeTo: this.route });
  }
}
